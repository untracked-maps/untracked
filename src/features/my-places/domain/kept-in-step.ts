import {
  catchError,
  concat,
  concatMap,
  defer,
  distinctUntilChanged,
  EMPTY,
  ignoreElements,
  map,
  merge,
  mergeScan,
  type Observable,
  of,
  startWith,
  switchMap,
  take
} from 'rxjs';

type Keeping<Value, State, Edit> = {
  readonly stored: () => Observable<Value>;
  readonly store: (value: Value) => Observable<void>;
  readonly first: State;
  readonly keptOf: (state: State) => Value;
  readonly refreshed: (state: State, value: Value) => State;
  readonly edited: (state: State, edit: Edit) => State;
};

type Changes<Edit> = {
  readonly edits: Observable<Edit>;
  readonly elsewhere: Observable<unknown>;
};

type Kept<State> = {
  readonly state: State;
  readonly onDevice: string | undefined;
};

type Read<Value> = {
  readonly value: Value;
  readonly text: string;
};

type Change<State> = (kept: Kept<State>) => Observable<Kept<State>>;

const ONE_AT_A_TIME = 1;

const readFrom = <Value>(stored: () => Observable<Value>): Observable<Read<Value> | undefined> =>
  defer(stored).pipe(
    take(1),
    map((value) => ({ value, text: JSON.stringify(value) })),
    catchError(() => of(undefined))
  );

const inStepWith =
  <Value, State, Edit>({ stored, refreshed }: Keeping<Value, State, Edit>): Change<State> =>
  (kept): Observable<Kept<State>> =>
    readFrom(stored).pipe(
      map((device) =>
        device === undefined || device.text === kept.onDevice
          ? kept
          : { state: refreshed(kept.state, device.value), onDevice: device.text }
      )
    );

const written = <Value, State, Edit>(
  { stored, store, keptOf }: Keeping<Value, State, Edit>,
  state: State
): Observable<Kept<State>> =>
  concat(
    store(keptOf(state)).pipe(
      catchError(() => EMPTY),
      ignoreElements()
    ),
    readFrom(stored).pipe(map((device) => ({ state, onDevice: device?.text })))
  );

const editedBy =
  <Value, State, Edit>(keeping: Keeping<Value, State, Edit>) =>
  (edit: Edit): Change<State> =>
  (kept): Observable<Kept<State>> =>
    inStepWith(keeping)(kept).pipe(concatMap(({ state }) => written(keeping, keeping.edited(state, edit))));

const keptInStep = <Value, State, Edit>(
  keeping: Keeping<Value, State, Edit>,
  { edits, elsewhere }: Changes<Edit>
): Observable<State> =>
  inStepWith(keeping)({ state: keeping.first, onDevice: undefined }).pipe(
    switchMap((start) =>
      merge(edits.pipe(map(editedBy(keeping))), elsewhere.pipe(map(() => inStepWith(keeping)))).pipe(
        mergeScan((kept, change) => change(kept), start, ONE_AT_A_TIME),
        startWith(start)
      )
    ),
    map(({ state }) => state),
    distinctUntilChanged()
  );

export { keptInStep };
