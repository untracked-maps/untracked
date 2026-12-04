import {
  catchError,
  combineLatest,
  concat,
  defer,
  distinctUntilChanged,
  EMPTY,
  ignoreElements,
  map,
  merge,
  type Observable,
  of,
  shareReplay,
  startWith,
  switchMap,
  take,
  timer,
  withLatestFrom
} from 'rxjs';
import type { CategoryKey } from '../../../domain/categories';
import type { Found } from '../../../domain/found';
import type { Coordinates, LoadPlaces, Place } from '../../../domain/place';
import type { Where } from '../../../domain/zone';
import type { BearsEveryWord } from './bearing';
import { brandOf } from './brand';
import { zonedWhereOf } from './entered-in-zone';
import { enteredOn } from './entered-on';
import { type Entered, isPlace } from './entered-search';
import type { AskOnline } from './online-answers';
import type { FindPlaces, Index, SearchState, Told } from './search-state';

type IndexPlaces = (places: readonly Place[]) => Observable<FindPlaces>;

type LoadBearing = () => Observable<BearsEveryWord>;

type LoadOnline = () => Observable<AskOnline>;

type SearchPlacesPorts = {
  readonly loadPlaces: LoadPlaces;
  readonly indexPlaces: IndexPlaces;
  readonly loadBearing: LoadBearing;
  readonly loadOnline?: LoadOnline;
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

const FAILED: Told = { online: 'failed' };

const stateOf = (
  query: string,
  places: readonly Found[],
  [reference, category]: readonly [Coordinates, CategoryKey | undefined],
  told: Told = {}
): SearchState =>
  places.length > 0
    ? { kind: 'found', query, places, from: reference, brand: category === undefined ? brandOf(places) : undefined, ...told }
    : { kind: 'not-found', query, ...told };

type Seen = readonly [Coordinates, CategoryKey | undefined, Where | undefined];

const answeredWith =
  (query: string, online$: Observable<AskOnline> | undefined) =>
  ([index, reference, category, where]: readonly [Index, ...Seen]): Observable<SearchState> => {
    if (index.kind === 'unavailable') {
      return of(UNAVAILABLE);
    }
    const local = index.findPlaces(query, reference);
    const state = stateOf(query, local, [reference, category]);
    if (online$ === undefined || category !== undefined || zonedWhereOf(category, where) !== undefined) {
      return of(state);
    }
    const asked = { query, near: reference, local, strong: local.filter(isPlace).some(index.bearsEveryWord(query)) };
    return concat(
      local.length > 0 ? of(state) : EMPTY,
      online$.pipe(
        switchMap((ask) => ask(asked)),
        map((places) => stateOf(query, places, [reference, category])),
        catchError(() => of(stateOf(query, local, [reference, category], FAILED)))
      )
    );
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

type Sources = readonly [Observable<Coordinates>, Observable<CategoryKey | undefined>, Observable<Where | undefined>];

const answerWith =
  (index$: Observable<Index>, sources: Sources, online$: Observable<AskOnline> | undefined) =>
  (typed: string): Observable<SearchState> =>
    concat(
      of<SearchState>({ kind: 'searching', query: typed }),
      timer(TYPING_PAUSE).pipe(
        switchMap(() => index$),
        take(1),
        withLatestFrom(...sources),
        switchMap(answeredWith(typed, online$))
      )
    );

const isSearched = (typed: string): boolean => typed.length >= SHORTEST_QUERY;

const onlineOf = (loadOnline: LoadOnline | undefined): Observable<AskOnline> | undefined =>
  loadOnline === undefined ? undefined : defer(loadOnline).pipe(take(1), shareReplay(1));

const searchPlaces =
  (ports: SearchPlacesPorts) =>
  (inputs: SearchPlacesInputs): SearchPlaces => {
    const { wake, query, mapView, entered = of(), category = of(undefined), where = of(undefined) } = inputs;
    const index$ = indexOnWake(ports, wake);
    const reference$ = referenceOf(mapView);
    const category$ = category.pipe(startWith(undefined));
    const where$ = where.pipe(startWith(undefined));
    const answerTo = answerWith(index$, [reference$, category$, where$], onlineOf(ports.loadOnline));
    const states$ = query.pipe(
      map((typed) => typed.trim()),
      distinctUntilChanged(),
      switchMap((typed) => (isSearched(typed) ? answerTo(typed) : of(IDLE))),
      startWith(IDLE)
    );
    const told$ = merge(index$.pipe(ignoreElements()), states$).pipe(shareReplay({ bufferSize: 1, refCount: true }));
    return {
      states: told$,
      entered: enteredOn(index$, [category$, reference$, where$, told$], isSearched)(entered)
    };
  };

export { type IndexPlaces, type LoadBearing, type LoadOnline, searchPlaces };
