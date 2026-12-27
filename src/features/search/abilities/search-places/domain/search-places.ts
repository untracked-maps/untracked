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
import type { RowKey } from '../../../domain/categories';
import { type Found, isPlace, type Named } from '../../../domain/found';
import type { Coordinates, LoadPlaces, Place } from '../../../domain/place';
import type { Where } from '../../../domain/zone';
import type { BearsEveryWord } from './bearing';
import { brandOf } from './brand';
import { countedInZone, zonedWhereOf } from './entered-in-zone';
import { enteredOn } from './entered-on';
import type { Entered } from './entered-search';
import type { AskOnline } from './online-answers';
import { type Ready, readyOf } from './ready-with-mine';
import type { FindPlaces, Index, IndexMine, Mine, SavedPlace, SearchState, Told } from './search-state';
import { takenOn } from './taken-on';

type IndexPlaces = (places: readonly Named[]) => Observable<FindPlaces>;

type LoadBearing = () => Observable<BearsEveryWord>;

type LoadOnline = () => Observable<AskOnline>;

type SearchPlacesPorts = {
  readonly loadPlaces: LoadPlaces;
  readonly indexPlaces: IndexPlaces;
  readonly loadBearing: LoadBearing;
  readonly loadOnline?: LoadOnline;
  readonly indexMine?: IndexMine;
};

type SearchPlacesInputs = {
  readonly wake: Observable<void>;
  readonly query: Observable<string>;
  readonly mapView: Observable<{ readonly center: Coordinates }>;
  readonly entered?: Observable<string>;
  readonly taking?: Observable<string>;
  readonly category?: Observable<RowKey | undefined>;
  readonly where?: Observable<Where | undefined>;
  readonly saved?: Observable<readonly SavedPlace[]>;
};

type SearchPlaces = {
  readonly states: Observable<SearchState>;
  readonly entered: Observable<Entered>;
  readonly taken: Observable<Found>;
};

const SHORTEST_QUERY = 2;

const TYPING_PAUSE = 250;

const CENTRE_OF_PARIS: Coordinates = { longitude: 2.3522, latitude: 48.8566 };

const IDLE: SearchState = { kind: 'idle' };

const UNAVAILABLE: SearchState = { kind: 'unavailable' };

const readyIndex =
  (places: readonly Place[]) =>
  ([findPlaces, bearsEveryWord]: readonly [FindPlaces, BearsEveryWord]): Index => ({
    findPlaces,
    bearsEveryWord,
    known: new Map(places.map((place) => [place.id, place]))
  });

const FAILED: Told = { online: 'failed' };

type Seen = readonly [Coordinates, RowKey | undefined, Where | undefined];

const stateWith =
  (query: string, mine: Mine, [reference, category]: Seen) =>
  (found: readonly Found[], told: Told = {}): SearchState => {
    const { places, saved } = mine.lead(query, reference)(found);
    return places.length > 0
      ? {
          kind: 'found',
          query,
          places,
          from: reference,
          brand: category === undefined ? brandOf(places) : undefined,
          ...(saved === undefined ? {} : { saved }),
          ...told
        }
      : { kind: 'not-found', query, ...told };
  };

const answeredWith =
  (query: string, online$: Observable<AskOnline> | undefined) =>
  ([[index, mine], ...seen]: readonly [Ready, ...Seen]): Observable<SearchState> => {
    const [reference, category, where] = seen;
    const stateOf = stateWith(query, mine, seen);
    const local = index.findPlaces(query, reference);
    const zoned = zonedWhereOf(category, where);
    const state = countedInZone(zoned, index)(stateOf(local));
    if (online$ === undefined || category !== undefined || zoned !== undefined) {
      return of(state);
    }
    const asked = { query, near: reference, local, strong: local.filter(isPlace).some(index.bearsEveryWord(query)) };
    return concat(
      state.kind === 'found' ? of(state) : EMPTY,
      online$.pipe(
        switchMap((ask) => ask(asked)),
        map((places) => stateOf(places)),
        catchError(() => of(stateOf(local, FAILED)))
      )
    );
  };

const indexOnWake = ({ loadPlaces, indexPlaces, loadBearing }: SearchPlacesPorts, wake: Observable<void>): Observable<Index> =>
  wake.pipe(
    take(1),
    shareReplay(1),
    switchMap(() =>
      loadPlaces().pipe(
        switchMap((places) => combineLatest([indexPlaces(places), loadBearing()]).pipe(map(readyIndex(places))))
      )
    ),
    shareReplay(1)
  );

const loadedAhead = (index$: Observable<Index>): Observable<never> =>
  index$.pipe(
    ignoreElements(),
    catchError(() => EMPTY)
  );

const referenceOf = (mapView: Observable<{ readonly center: Coordinates }>): Observable<Coordinates> =>
  mapView.pipe(
    map(({ center }) => center),
    startWith(CENTRE_OF_PARIS)
  );

type Sources = readonly [Observable<Coordinates>, Observable<RowKey | undefined>, Observable<Where | undefined>];

const answerWith =
  (index$: Observable<Ready>, sources: Sources, online$: Observable<AskOnline> | undefined) =>
  (typed: string): Observable<SearchState> =>
    concat(
      of<SearchState>({ kind: 'searching', query: typed }),
      timer(TYPING_PAUSE).pipe(
        switchMap(() => index$),
        take(1),
        withLatestFrom(...sources),
        switchMap(answeredWith(typed, online$)),
        catchError(() => of(UNAVAILABLE))
      )
    );

const isSearched = (typed: string): boolean => typed.length >= SHORTEST_QUERY;

const onlineOf = (loadOnline: LoadOnline | undefined): Observable<AskOnline> | undefined =>
  loadOnline === undefined ? undefined : defer(loadOnline).pipe(take(1), shareReplay(1));

const NOT_GIVEN = { entered: of(), taking: of(), category: of(undefined), where: of(undefined), saved: of([]) };

const searchPlaces =
  (ports: SearchPlacesPorts) =>
  (inputs: SearchPlacesInputs): SearchPlaces => {
    const { wake, query, mapView, entered, taking, category, where, saved } = { ...NOT_GIVEN, ...inputs };
    const index$ = indexOnWake(ports, wake);
    const ready$ = readyOf(index$, saved, ports.indexMine).pipe(shareReplay(1));
    const reference$ = referenceOf(mapView);
    const category$ = category.pipe(startWith(undefined));
    const where$ = where.pipe(startWith(undefined));
    const answerTo = answerWith(ready$, [reference$, category$, where$], onlineOf(ports.loadOnline));
    const states$ = query.pipe(
      map((typed) => typed.trim()),
      distinctUntilChanged(),
      switchMap((typed) => (isSearched(typed) ? answerTo(typed) : of(IDLE))),
      startWith(IDLE)
    );
    const told$ = merge(loadedAhead(index$), states$).pipe(shareReplay({ bufferSize: 1, refCount: true }));
    return {
      states: told$,
      entered: enteredOn(index$, [category$, reference$, where$, told$], isSearched)(entered),
      taken: takenOn(told$)(taking)
    };
  };

export { type IndexPlaces, type LoadBearing, type LoadOnline, searchPlaces };
