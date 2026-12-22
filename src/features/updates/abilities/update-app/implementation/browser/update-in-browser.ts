import { catchError, defer, fromEvent, map, merge, type Observable, of, startWith } from 'rxjs';
import type { UpdateAppInputs, UpdateAppPorts, UpdateNowPorts } from '../../domain/update-app';

type Host = EventTarget & {
  readonly navigator: Pick<Navigator, 'onLine'>;
  readonly location: Pick<Location, 'pathname' | 'reload'>;
  readonly performance: Pick<Performance, 'now'>;
  readonly sessionStorage: Pick<Storage, 'getItem' | 'setItem'>;
  readonly fetch: (url: string, init: RequestInit) => Promise<Pick<Response, 'ok'>>;
};

type UpdateInBrowser = Pick<UpdateAppPorts, 'openedFor' | 'remembersReload' | 'reload'> &
  Pick<UpdateNowPorts, 'siteAnswers'> &
  Pick<UpdateAppInputs, 'missing' | 'online'>;

const LONGEST_WAIT = 5000;

const RELOADED_FROM = 'untracked-maps.reloaded-from.';

const updateInBrowser = (host: Host, version: string): UpdateInBrowser => ({
  missing: fromEvent(host, 'vite:preloadError'),
  online: merge(fromEvent(host, 'online'), fromEvent(host, 'offline')).pipe(
    startWith(undefined),
    map(() => host.navigator.onLine)
  ),
  openedFor: (): number => host.performance.now(),
  remembersReload: (): boolean => {
    const key = `${RELOADED_FROM}${version}`;
    try {
      const isFirst = host.sessionStorage.getItem(key) === null;
      host.sessionStorage.setItem(key, 'true');
      return isFirst;
    } catch {
      return false;
    }
  },
  reload: (): void => host.location.reload(),
  siteAnswers: (): Observable<boolean> =>
    defer(() => host.fetch(host.location.pathname, { cache: 'reload', signal: AbortSignal.timeout(LONGEST_WAIT) })).pipe(
      map(({ ok }) => ok),
      catchError(() => of(false))
    )
});

export { updateInBrowser };
