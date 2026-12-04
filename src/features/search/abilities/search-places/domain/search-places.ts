import {
  catchError,
  combineLatest,
  concat,
  distinctUntilChanged,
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
  timer,
  withLatestFrom
} from 'rxjs';
import type { CategoryKey } from '../../../domain/categories';
import type { Coordinates, LoadPlaces, Place } from '../../../domain/place';
import type { Where } from '../../../domain/zone';
import type { BearsEveryWord } from './bearing';
import { brandOf } from './brand';
import { enteredOn } from './entered-on';
import type { Entered } from './entered-search';
import type { FindPlaces, Index, SearchState } from './search-state';

type IndexPlaces = (places: readonly Place[]) => Observable<FindPlaces>;

type LoadBearing = () => Observable<BearsEveryWord>;

type SearchPlacesPorts = {
  readonly loadPlaces: LoadPlaces;
  readonly indexPlaces: IndexPlaces;
  readonly loadBearing: LoadBearing;
};

type SearchPlacesInputs = {
  readonly wake: Observable<void>;
  readonly query: Observable<string>;
  readonly mapView: Observable<{ readonly center: Coordinates }>;
  readonly entered?: Observable<string>;
  readonly category?: Observable<CategoryKey | undefined>;
  readonly where?: Observable<Where | undefined>;
};

type SearchPlaces = {
  readonly states: Observable<SearchState>;
  readonly entered: Observable<Entered>;
};

const SHORTEST_QUERY = 2;

const TYPING_PAUSE = 250;

const CENTRE_OF_PARIS: Coordinates = { longitude: 2.3522, latitude: 48.8566 };

const IDLE: SearchState = { kind: 'idle' };

const NO_INDEX: Index = { kind: 'unavailable' };

const UNAVAILABLE: SearchState = { kind: 'unavailable' };

const readyIndex = ([findPlaces, bearsEveryWord]: readonly [FindPlaces, BearsEveryWord]): Index => ({
  kind: 'ready',
  findPlaces,
  bearsEveryWord
});

const stateOf = (
  query: string,
  index: Index,
  [reference, category]: readonly [Coordinates, CategoryKey | undefined]
): SearchState => {
  if (index.kind === 'unavailable') {
    return UNAVAILABLE;
  }
  const places = index.findPlaces(query, reference);
  return places.length > 0
    ? { kind: 'found', query, places, from: reference, brand: category === undefined ? brandOf(places) : undefined }
    : { kind: 'not-found', query };
};

const indexOnWake = ({ loadPlaces, indexPlaces, loadBearing }: SearchPlacesPorts, wake: Observable<void>): Observable<Index> =>
  wake.pipe(
    take(1),
    switchMap(() =>
      loadPlaces().pipe(
        switchMap((places) => combineLatest([indexPlaces(places), loadBearing()])),
        map(readyIndex)
      )
    ),
    catchError(() => of(NO_INDEX)),
    shareReplay(1)
  );

const referenceOf = (mapView: Observable<{ readonly center: Coordinates }>): Observable<Coordinates> =>
  mapView.pipe(
    map(({ center }) => center),
    startWith(CENTRE_OF_PARIS)
  );

const answerWith =
  (index$: Observable<Index>, reference$: Observable<Coordinates>, category$: Observable<CategoryKey | undefined>) =>
  (typed: string): Observable<SearchState> =>
    concat(
      of<SearchState>({ kind: 'searching', query: typed }),
      timer(TYPING_PAUSE).pipe(
        switchMap(() => index$),
        take(1),
        withLatestFrom(reference$, category$),
        map(([index, ...seen]) => stateOf(typed, index, seen))
      )
    );

const isSearched = (typed: string): boolean => typed.length >= SHORTEST_QUERY;

const searchPlaces =
  (ports: SearchPlacesPorts) =>
  (inputs: SearchPlacesInputs): SearchPlaces => {
    const { wake, query, mapView, entered = of(), category = of(undefined), where = of(undefined) } = inputs;
    const index$ = indexOnWake(ports, wake);
    const reference$ = referenceOf(mapView);
    const category$ = category.pipe(startWith(undefined));
    const answerTo = answerWith(index$, reference$, category$);
    const states$ = query.pipe(
      map((typed) => typed.trim()),
      distinctUntilChanged(),
      switchMap((typed) => (isSearched(typed) ? answerTo(typed) : of(IDLE))),
      startWith(IDLE)
    );
    return {
      states: merge(index$.pipe(ignoreElements()), states$).pipe(share()),
      entered: enteredOn(index$, [category$, reference$, where], isSearched)(entered)
    };
  };

export { type IndexPlaces, type LoadBearing, searchPlaces };
