import {
  catchError,
  filter,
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
import type { Coordinates, Place } from '../../../domain/place';
import type { CategoryKey } from './categories';
import { MOST_PLACES, nearestOfCategory } from './nearest-of-category';
import type { LoadPlacesIn, MapArea } from './places-in-area';

type SearchByTypePorts = {
  readonly loadPlacesIn: LoadPlacesIn;
};

type SearchByTypeInputs = {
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
      readonly places: readonly [Place, ...Place[]];
      readonly framed: boolean;
      readonly position?: Coordinates;
    }
  | { readonly status: 'none-near'; readonly category: CategoryKey }
  | { readonly status: 'unavailable'; readonly category: CategoryKey };

type Asked = {
  readonly category: CategoryKey | undefined;
  readonly area: MapArea;
  readonly position: Coordinates | undefined;
  readonly framed: boolean;
};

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

const isNotEmpty = (places: readonly Place[]): places is readonly [Place, ...Place[]] => places.length > 0;

const resultOf = (category: CategoryKey, { area, position, framed }: Asked, places: readonly Place[]): KindSearch => {
  const nearest = nearestOfCategory(places, area.center);
  if (!isNotEmpty(nearest)) {
    return { status: 'none-near', category };
  }
  return position === undefined
    ? { status: 'found', category, places: nearest, framed }
    : { status: 'found', category, places: nearest, framed, position };
};

const searchOf =
  (loadPlacesIn: LoadPlacesIn) =>
  (asked: Asked): Observable<KindSearch> => {
    const { category, area, framed } = asked;
    return category === undefined
      ? of(CLOSED)
      : loadPlacesIn({ bbox: area.bounds, category, limit: MOST_PLACES }).pipe(
          take(1),
          map((places) => resultOf(category, asked, places)),
          catchError(() => of<KindSearch>({ status: 'unavailable', category })),
          startWith<KindSearch>(...(framed ? [{ status: 'searching', category } as const] : []))
        );
  };

const isListOpen = ({ category }: Asked): boolean => category !== undefined;

const searchByType =
  ({ loadPlacesIn }: SearchByTypePorts) =>
  ({ chosen, mapView, stops = of(), position = of(undefined) }: SearchByTypeInputs): Observable<KindSearch> => {
    const area$ = mapView.pipe(startWith(UNSEEN));
    const position$ = position.pipe(startWith(undefined), shareReplay({ bufferSize: 1, refCount: true }));
    const chosen$ = chosen.pipe(share());
    return merge(
      chosen$.pipe(
        withLatestFrom(area$, position$),
        map(([category, area, at]): Asked => ({ category, area, position: at, framed: true }))
      ),
      stops.pipe(
        withLatestFrom(chosen$.pipe(startWith(undefined)), position$),
        map(([area, category, at]): Asked => ({ category, area, position: at, framed: false })),
        filter(isListOpen)
      )
    ).pipe(switchMap(searchOf(loadPlacesIn)), startWith(CLOSED), shareReplay({ bufferSize: 1, refCount: true }));
  };

type FoundPlaces = Extract<KindSearch, { readonly status: 'found' }>;

const isFramed = (search: KindSearch): search is FoundPlaces => search.status === 'found' && search.framed;

const placesFoundAt = (search$: Observable<KindSearch>): Observable<readonly [Coordinates, ...Coordinates[]]> =>
  search$.pipe(
    filter(isFramed),
    map(({ places: [first, ...others] }) => [first.coordinates, ...others.map(({ coordinates }) => coordinates)] as const)
  );

export { type KindSearch, placesFoundAt, searchByType };
