import {
  catchError,
  combineLatest,
  connect,
  defer,
  distinctUntilChanged,
  EMPTY,
  exhaustMap,
  filter,
  interval,
  map,
  merge,
  type Observable,
  of,
  ReplaySubject,
  startWith,
  switchMap,
  take,
  withLatestFrom
} from 'rxjs';

type UpdateAppPorts = {
  readonly newVersion: () => Observable<boolean>;
  readonly openedFor: () => number;
  readonly textArrived: () => boolean;
  readonly remembersReload: () => boolean;
  readonly reload: () => void;
};

type UpdateAppInputs = {
  readonly returns: Observable<unknown>;
  readonly missing: Observable<unknown>;
  readonly free: Observable<boolean>;
  readonly online: Observable<boolean>;
};

type UpdateNowPorts = Pick<UpdateAppPorts, 'reload'> & {
  readonly siteAnswers: () => Observable<boolean>;
};

const OPENING_TIME = 15_000;

const TIME_BETWEEN_CHECKS = 600_000;

const once = (checks: Observable<boolean>): Observable<boolean> => checks.pipe(filter(Boolean), take(1));

const reloaded = (reload: () => void): Observable<never> =>
  defer(() => {
    reload();
    return EMPTY;
  });

const offeredTo = ({ free, online }: UpdateAppInputs, broken: Observable<boolean>): Observable<boolean> =>
  combineLatest([free, online, broken.pipe(startWith(false))]).pipe(
    map(([isFree, isOnline, isBroken]) => isOnline && (isFree || isBroken))
  );

const takenOnFailure = (free: Observable<boolean>): Observable<boolean> => free.pipe(catchError(() => of(false)));

const updateApp =
  ({ newVersion, openedFor, textArrived, remembersReload, reload }: UpdateAppPorts) =>
  ({ free, ...others }: UpdateAppInputs): Observable<boolean> => {
    const inputs = { ...others, free: takenOnFailure(free) };
    const checks = merge(inputs.returns, interval(TIME_BETWEEN_CHECKS)).pipe(exhaustMap(newVersion));
    const proposed = (broken: Observable<boolean>): Observable<boolean> =>
      once(merge(checks, broken)).pipe(
        withLatestFrom(inputs.free),
        map(([, isFree]) => isFree && openedFor() < OPENING_TIME && !textArrived() && remembersReload()),
        switchMap((alone: boolean) => (alone ? reloaded(reload) : offeredTo(inputs, broken)))
      );
    return once(inputs.missing.pipe(exhaustMap(newVersion))).pipe(
      connect(proposed, { connector: () => new ReplaySubject<boolean>(1) }),
      startWith(false),
      distinctUntilChanged()
    );
  };

const updateNow =
  ({ siteAnswers, reload }: UpdateNowPorts) =>
  (asks: Observable<unknown>): Observable<'unreachable'> =>
    asks.pipe(
      exhaustMap(siteAnswers),
      switchMap((answers: boolean) => (answers ? reloaded(reload) : of('unreachable' as const)))
    );

export { type UpdateAppInputs, type UpdateAppPorts, type UpdateNowPorts, updateApp, updateNow };
