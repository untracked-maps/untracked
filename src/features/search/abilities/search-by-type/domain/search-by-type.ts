import {
  catchError,
  filter,
  ignoreElements,
  map,
  merge,
  type Observable,
  of,
  share,
  shareReplay,
  startWith,
  switchMap,
  take,
  withLatestFrom
} from 'rxjs';
import type { CategoryKey } from '../../../domain/categories';
import type { Coordinates, Place } from '../../../domain/place';
import { type Filters, filtersOf } from './filtered-places';
import { type Chosen, type Filtering, type FilteringInputs, filteringOf } from './list-filtering';
import type { Opening } from './list-filters';
import type { When } from './moments';
import { nearestTo } from './nearest-of-category';
import type { LoadPlacesIn, MapArea } from './places-in-area';

type OpeningsAt = (places: readonly Place[], when: When) => Observable<ReadonlyMap<string, Opening>>;

type SearchByTypePorts = {
  readonly loadPlacesIn: LoadPlacesIn;
  readonly openingsAt?: OpeningsAt;
};

type SearchByTypeInputs = FilteringInputs & {
  readonly chosen: Observable<CategoryKey | undefined>;
  readonly mapView: Observable<MapArea>;
  readonly stops?: Observable<MapArea>;
  readonly position?: Observable<Coordinates | undefined>;
};

type KindSearch =
  | { readonly status: 'closed' }
  | { readonly status: 'searching'; readonly category: CategoryKey }
  | {
      readonly status: 'found';
      readonly category: CategoryKey;
      readonly places: readonly Place[];
      readonly framed: boolean;
      readonly position?: Coordinates;
      readonly filters?: Filters;
      readonly timetabled?: readonly string[];
    }
  | { readonly status: 'none-near'; readonly category: CategoryKey }
  | { readonly status: 'unavailable'; readonly category: CategoryKey };

type Asked = {
  readonly category: CategoryKey | undefined;
  readonly area: MapArea;
  readonly position: Coordinates | undefined;
  readonly framed: boolean;
};

type Loaded = Omit<Asked, 'category'> & {
  readonly category: CategoryKey;
  readonly places: readonly [Place, ...Place[]];
};

const MOST_LOADED = 80;

const FILTERLESS: readonly CategoryKey[] = ['metro'];

const MOST_STATIONS = 8;

const MOST_TIMETABLED = 5;

const CENTRE_OF_PARIS: Coordinates = { longitude: 2.3522, latitude: 48.8566 };

const UNSEEN: MapArea = {
  center: CENTRE_OF_PARIS,
  bounds: {
    west: CENTRE_OF_PARIS.longitude,
    south: CENTRE_OF_PARIS.latitude,
    east: CENTRE_OF_PARIS.longitude,
    north: CENTRE_OF_PARIS.latitude
  }
};

const CLOSED: KindSearch = { status: 'closed' };

const NO_OPENINGS: ReadonlyMap<string, Opening> = new Map();

const unknownOpenings = (): Observable<ReadonlyMap<string, Opening>> => of(NO_OPENINGS);

const isFirstOfItsName = (place: Place, index: number, places: readonly Place[]): boolean =>
  places.findIndex(({ name }) => name === place.name) === index;

const isNotEmpty = (places: readonly Place[]): places is readonly [Place, ...Place[]] => places.length > 0;

const resultOf = (
  { category, places, position, framed }: Loaded,
  filtering: Filtering,
  openings: ReadonlyMap<string, Opening> | undefined
): KindSearch => {
  const found = { status: 'found', category, framed, ...(position === undefined ? {} : { position }) } as const;
  if (FILTERLESS.includes(category)) {
    const stations = places.filter(isFirstOfItsName).slice(0, MOST_STATIONS);
    return { ...found, places: stations, timetabled: stations.slice(0, MOST_TIMETABLED).map(({ id }) => id) };
  }
  const { kept, ...filters } = filtersOf(places, filtering, openings);
  return { ...found, places: kept, filters };
};

const filteredOf =
  (openingsAt: OpeningsAt, loaded: Loaded) =>
  (filtering: Filtering, rank: number): Observable<KindSearch> => {
    const first = { ...loaded, framed: loaded.framed && rank === 0 };
    const { when } = filtering;
    return when === undefined || FILTERLESS.includes(loaded.category)
      ? of(resultOf(first, filtering, undefined))
      : openingsAt(loaded.places, when).pipe(
          take(1),
          catchError(unknownOpenings),
          map((openings) => resultOf(first, filtering, openings))
        );
  };

const loadedOf = (category: CategoryKey, asked: Asked, places: readonly Place[]): Loaded | KindSearch => {
  const nearest = places.toSorted(nearestTo(asked.area.center));
  return isNotEmpty(nearest) ? { ...asked, category, places: nearest } : { status: 'none-near', category };
};

const isLoaded = (value: Loaded | KindSearch): value is Loaded => !('status' in value);

const searchOf =
  (loadPlacesIn: LoadPlacesIn, openingsAt: OpeningsAt, filtering$: Observable<Chosen>) =>
  (asked: Asked): Observable<KindSearch> => {
    const { category, area, framed } = asked;
    return category === undefined
      ? of(CLOSED)
      : loadPlacesIn({ bbox: area.bounds, category, limit: MOST_LOADED }).pipe(
          take(1),
          map((places) => loadedOf(category, asked, places)),
          switchMap((loaded) =>
            isLoaded(loaded)
              ? filtering$.pipe(
                  filter((filtering) => filtering.category === loaded.category),
                  switchMap(filteredOf(openingsAt, loaded))
                )
              : of(loaded)
          ),
          catchError(() => of<KindSearch>({ status: 'unavailable', category })),
          startWith<KindSearch>(...(framed ? [{ status: 'searching', category } as const] : []))
        );
  };

const isListOpen = ({ category }: Asked): boolean => category !== undefined;

const searchByType =
  ({ loadPlacesIn, openingsAt = unknownOpenings }: SearchByTypePorts) =>
  (inputs: SearchByTypeInputs): Observable<KindSearch> => {
    const { chosen, mapView, stops = of(), position = of(undefined) } = inputs;
    const area$ = mapView.pipe(startWith(UNSEEN));
    const position$ = position.pipe(startWith(undefined), shareReplay({ bufferSize: 1, refCount: true }));
    const chosen$ = chosen.pipe(share());
    const filtering$ = filteringOf(chosen$, inputs);
    return merge(
      filtering$.pipe(ignoreElements()),
      merge(
        chosen$.pipe(
          withLatestFrom(area$, position$),
          map(([category, area, at]): Asked => ({ category, area, position: at, framed: true }))
        ),
        stops.pipe(
          withLatestFrom(chosen$.pipe(startWith(undefined)), position$),
          map(([area, category, at]): Asked => ({ category, area, position: at, framed: false })),
          filter(isListOpen)
        )
      ).pipe(switchMap(searchOf(loadPlacesIn, openingsAt, filtering$)))
    ).pipe(startWith(CLOSED), shareReplay({ bufferSize: 1, refCount: true }));
  };

type FoundPlaces = Extract<KindSearch, { readonly status: 'found' }>;

const isFramed = (search: KindSearch): search is FoundPlaces & { readonly places: readonly [Place, ...Place[]] } =>
  search.status === 'found' && search.framed && search.places.length > 0;

const placesShownOf = (search: FoundPlaces): readonly Place[] => [...search.places, ...(search.filters?.apart ?? [])];

const placesPinnedOf = (search: FoundPlaces): readonly Place[] =>
  search.timetabled === undefined ? placesShownOf(search) : [];

const placesFoundAt = (search$: Observable<KindSearch>): Observable<readonly [Coordinates, ...Coordinates[]]> =>
  search$.pipe(
    filter(isFramed),
    map(({ places: [first, ...others] }) => [first.coordinates, ...others.map(({ coordinates }) => coordinates)] as const)
  );

export { type KindSearch, type OpeningsAt, placesFoundAt, placesPinnedOf, placesShownOf, searchByType };
