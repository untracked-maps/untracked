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
import type { CategoryKey, ListKey } from '../../../domain/categories';
import type { Coordinates, Place } from '../../../domain/place';
import type { Zone } from '../../../domain/zone';
import { type Filters, filtersOf } from './filtered-places';
import { type ChosenCategory, keyOf, type ListChoice, zonedOf } from './list-choice';
import { type Chosen, type Filtering, type FilteringInputs, filteringOf } from './list-filtering';
import type { Opening } from './list-filters';
import type { When } from './moments';
import { MOST_NAMED, type NamedList, namedOrderOf } from './named-list';
import { MOST_PLACES, nearestTo } from './nearest-of-category';
import { type LoadPlacesIn, type MapArea, UNSEEN } from './places-in-area';

type OpeningsAt = (places: readonly Place[], when: When) => Observable<ReadonlyMap<string, Opening>>;

type SearchByTypePorts = {
  readonly loadPlacesIn: LoadPlacesIn;
  readonly openingsAt?: OpeningsAt;
};

type SearchByTypeInputs = FilteringInputs & {
  readonly chosen: Observable<ListChoice | undefined>;
  readonly mapView: Observable<MapArea>;
  readonly stops?: Observable<MapArea>;
  readonly position?: Observable<Coordinates | undefined>;
};

type KindSearch =
  | { readonly status: 'closed' }
  | { readonly status: 'searching'; readonly category: CategoryKey }
  | {
      readonly status: 'found';
      readonly category: ListKey;
      readonly places: readonly Place[];
      readonly framed: boolean;
      readonly name?: string;
      readonly fromYou?: boolean;
      readonly zone?: Zone;
      readonly position?: Coordinates;
      readonly filters?: Filters;
      readonly timetabled?: readonly string[];
    }
  | { readonly status: 'none-near'; readonly category: CategoryKey }
  | { readonly status: 'unavailable'; readonly category: CategoryKey };

type Asked = {
  readonly choice: ListChoice | undefined;
  readonly area: MapArea;
  readonly position: Coordinates | undefined;
  readonly framed: boolean;
};

type Loaded = Omit<Asked, 'choice'> & {
  readonly category: ListKey;
  readonly places: readonly [Place, ...Place[]];
  readonly most: number;
  readonly name?: string;
  readonly fromYou?: boolean;
  readonly zone?: Zone;
};

const MOST_LOADED = 80;

const FILTERLESS: readonly ListKey[] = ['metro'];

const MOST_STATIONS = 8;

const MOST_TIMETABLED = 5;

const CLOSED: KindSearch = { status: 'closed' };

const NO_OPENINGS: ReadonlyMap<string, Opening> = new Map();

const unknownOpenings = (): Observable<ReadonlyMap<string, Opening>> => of(NO_OPENINGS);

const isFirstOfItsName = (place: Place, index: number, places: readonly Place[]): boolean =>
  places.findIndex(({ name }) => name === place.name) === index;

const isNotEmpty = (places: readonly Place[]): places is readonly [Place, ...Place[]] => places.length > 0;

const resultOf = (
  { category, places, position, framed, most, name, fromYou, zone }: Loaded,
  filtering: Filtering,
  openings: ReadonlyMap<string, Opening> | undefined
): KindSearch => {
  const found = {
    status: 'found',
    category,
    framed,
    ...(position === undefined ? {} : { position }),
    ...(zone === undefined ? {} : { zone }),
    ...(name === undefined ? {} : { name, fromYou })
  } as const;
  if (FILTERLESS.includes(category)) {
    const stations = places.filter(isFirstOfItsName).slice(0, MOST_STATIONS);
    return { ...found, places: stations, timetabled: stations.slice(0, MOST_TIMETABLED).map(({ id }) => id) };
  }
  const { kept, ...filters } = filtersOf(places, filtering, openings, most);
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

type LoadedOf = (asked: Asked, chosen: ChosenCategory, places: readonly Place[]) => Loaded | KindSearch;

const loadedOf: LoadedOf = ({ choice: _, ...asked }, { category, zone }, places) => {
  const nearest = places.toSorted(nearestTo(zone?.center ?? asked.area.center));
  return isNotEmpty(nearest)
    ? { ...asked, category, places: nearest, most: MOST_PLACES, ...(zone === undefined ? {} : { zone }) }
    : { status: 'none-near', category };
};

const namedLoadedOf = ({ choice: _, ...asked }: Asked, named: NamedList): Loaded | KindSearch => {
  const { places, fromYou } = namedOrderOf(named, asked.area, asked.position);
  return isNotEmpty(places) ? { ...asked, category: 'named', places, most: MOST_NAMED, name: named.name, fromYou } : CLOSED;
};

const isLoaded = (value: Loaded | KindSearch): value is Loaded => !('status' in value);

const listedOf =
  (openingsAt: OpeningsAt, filtering$: Observable<Chosen>) =>
  (loaded: Loaded | KindSearch): Observable<KindSearch> =>
    isLoaded(loaded)
      ? filtering$.pipe(
          filter((filtering) => filtering.category === loaded.category),
          switchMap(filteredOf(openingsAt, loaded))
        )
      : of(loaded);

const searchOf =
  (loadPlacesIn: LoadPlacesIn, openingsAt: OpeningsAt, filtering$: Observable<Chosen>) =>
  (asked: Asked): Observable<KindSearch> => {
    const { choice, area, framed } = asked;
    if (choice === undefined) {
      return of(CLOSED);
    }
    if (typeof choice === 'object' && 'name' in choice) {
      return listedOf(openingsAt, filtering$)(namedLoadedOf(asked, choice));
    }
    const { category, zone } = zonedOf(choice);
    return loadPlacesIn({ bbox: zone?.bounds ?? area.bounds, category, limit: MOST_LOADED }).pipe(
      take(1),
      map((places) => loadedOf(asked, zonedOf(choice), places)),
      switchMap(listedOf(openingsAt, filtering$)),
      catchError(() => of<KindSearch>({ status: 'unavailable', category })),
      startWith<KindSearch>(...(framed ? [{ status: 'searching', category } as const] : []))
    );
  };

const searchByType =
  ({ loadPlacesIn, openingsAt = unknownOpenings }: SearchByTypePorts) =>
  (inputs: SearchByTypeInputs): Observable<KindSearch> => {
    const { chosen, mapView, stops = of(), position = of(undefined) } = inputs;
    const area$ = mapView.pipe(startWith(UNSEEN));
    const position$ = position.pipe(startWith(undefined), shareReplay({ bufferSize: 1, refCount: true }));
    const chosen$ = chosen.pipe(share());
    const filtering$ = filteringOf(chosen$.pipe(map(keyOf)), inputs);
    return merge(
      filtering$.pipe(ignoreElements()),
      merge(
        chosen$.pipe(
          withLatestFrom(area$, position$),
          map(([choice, area, at]): Asked => ({ choice, area, position: at, framed: true }))
        ),
        stops.pipe(
          withLatestFrom(chosen$.pipe(startWith(undefined)), position$),
          map(([area, choice, at]): Asked => ({ choice, area, position: at, framed: false })),
          filter(({ choice }) => typeof choice === 'string')
        )
      ).pipe(switchMap(searchOf(loadPlacesIn, openingsAt, filtering$)))
    ).pipe(startWith(CLOSED), shareReplay({ bufferSize: 1, refCount: true }));
  };

export { type KindSearch, type OpeningsAt, searchByType };
