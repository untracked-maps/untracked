import { catchError, defer, EMPTY, fromEvent, map, NEVER, Observable, startWith, switchMap } from 'rxjs';

type ScreenLock = { readonly release: () => Promise<void> };

type WakeLocks = { readonly request: (type: 'screen') => Promise<ScreenLock> };

type ShownPage = {
  readonly visibilityState: DocumentVisibilityState;
  readonly addEventListener: (type: 'visibilitychange', listener: () => void) => void;
  readonly removeEventListener: (type: 'visibilitychange', listener: () => void) => void;
};

const ignored = (): void => undefined;

const heldUntilLeft = (lock: ScreenLock): Observable<never> =>
  new Observable<never>(() => () => {
    lock.release().catch(ignored);
  });

const locked = (wakeLocks: WakeLocks): Observable<never> =>
  defer(() => wakeLocks.request('screen')).pipe(
    switchMap(heldUntilLeft),
    catchError(() => EMPTY)
  );

const screenAwake = (wakeLocks: WakeLocks | undefined, page: ShownPage): Observable<never> =>
  wakeLocks === undefined
    ? NEVER
    : fromEvent(page, 'visibilitychange').pipe(
        startWith(undefined),
        map(() => page.visibilityState === 'visible'),
        switchMap((visible: boolean) => (visible ? locked(wakeLocks) : EMPTY))
      );

export { screenAwake };
