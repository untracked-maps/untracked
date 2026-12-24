import {
  catchError,
  concatMap,
  defer,
  distinctUntilChanged,
  endWith,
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

type Kept<State, Edit> = {
  readonly state: State;
  readonly refused: readonly Edit[];
  readonly onDevice: string | undefined;
};

type Read<Value> = {
  readonly value: Value;
  readonly text: string;
};

type Change<State, Edit> = (kept: Kept<State, Edit>) => Observable<Kept<State, Edit>>;

const ONE_AT_A_TIME = 1;

const readFrom = <Value>(stored: () => Observable<Value>): Observable<Read<Value> | undefined> =>
  defer(stored).pipe(
    take(1),
    map((value) => ({ value, text: JSON.stringify(value) })),
    catchError(() => of(undefined))
  );

const madeAgain = <Value, State, Edit>(
  { refreshed, edited, keptOf }: Keeping<Value, State, Edit>,
  { state, refused }: Kept<State, Edit>,
  value: Value
): State => {
  const again = refused.reduce(edited, refreshed(state, value));
  return refreshed(again, keptOf(again));
};

const inStepWith =
  <Value, State, Edit>(keeping: Keeping<Value, State, Edit>): Change<State, Edit> =>
  (kept): Observable<Kept<State, Edit>> =>
    readFrom(keeping.stored).pipe(
      map((device) =>
        device === undefined || device.text === kept.onDevice
          ? kept
          : { ...kept, state: madeAgain(keeping, kept, device.value), onDevice: device.text }
      )
    );

const written = <Value, State, Edit>(
  { stored, store, keptOf }: Keeping<Value, State, Edit>,
  state: State,
  waiting: readonly Edit[]
): Observable<Kept<State, Edit>> =>
  store(keptOf(state)).pipe(
    ignoreElements(),
    endWith([]),
    catchError(() => of(waiting)),
    concatMap((refused) => readFrom(stored).pipe(map((device) => ({ state, refused, onDevice: device?.text }))))
  );

const editedBy =
  <Value, State, Edit>(keeping: Keeping<Value, State, Edit>) =>
  (edit: Edit): Change<State, Edit> =>
  (kept): Observable<Kept<State, Edit>> =>
    inStepWith(keeping)(kept).pipe(
      concatMap(({ state, refused }) => written(keeping, keeping.edited(state, edit), [...refused, edit]))
    );

const keptInStep = <Value, State, Edit>(
  keeping: Keeping<Value, State, Edit>,
  { edits, elsewhere }: Changes<Edit>
): Observable<State> =>
  inStepWith(keeping)({ state: keeping.first, refused: [], onDevice: undefined }).pipe(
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
