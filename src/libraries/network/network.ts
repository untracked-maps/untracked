import { filter, firstValueFrom, fromEvent, map, merge, type Observable, startWith, tap, timer } from 'rxjs';

type Host = EventTarget & {
  readonly navigator: Pick<Navigator, 'onLine'>;
};

type WhenOnline = <Loaded>(load: () => Promise<Loaded>) => Promise<Loaded>;

const onlineIn = (host: Host): Observable<boolean> =>
  merge(fromEvent(host, 'online'), fromEvent(host, 'offline')).pipe(
    startWith(undefined),
    map(() => host.navigator.onLine)
  );

const isOffline = ({ navigator }: Host): boolean => navigator.onLine === false;

const TRIES_AFTER_A_RETURN = 3;

const loadedFrom =
  (host: Host, pause: number) =>
  async <Loaded>(load: () => Promise<Loaded>, triesLeft: number): Promise<Loaded> => {
    const askedOffline = isOffline(host);
    try {
      return await load();
    } catch (missed) {
      if (askedOffline || isOffline(host)) {
        await firstValueFrom(onlineIn(host).pipe(filter(Boolean)));
        return loadedFrom(host, pause)(load, TRIES_AFTER_A_RETURN);
      }
      if (triesLeft === 0) {
        throw missed;
      }
      await firstValueFrom(timer(pause));
      return loadedFrom(host, pause)(load, triesLeft - 1);
    }
  };

const whenOnlineIn =
  (host: Host, pause: number): WhenOnline =>
  <Loaded>(load: () => Promise<Loaded>): Promise<Loaded> =>
    loadedFrom(host, pause)(load, 0);

const LOAD_MISSED = 'load-missed';

const loadsMissedIn = (host: EventTarget): Observable<unknown> => fromEvent(host, LOAD_MISSED);

const tellingMissedLoads =
  (host: Partial<Pick<EventTarget, 'dispatchEvent'>>, whenOnline: WhenOnline): WhenOnline =>
  async <Loaded>(load: () => Promise<Loaded>): Promise<Loaded> => {
    try {
      return await whenOnline(load);
    } catch (missed) {
      host.dispatchEvent?.(new Event(LOAD_MISSED));
      throw missed;
    }
  };

const isStyleSheet = (target: EventTarget | null): target is HTMLLinkElement =>
  target !== null && 'rel' in target && target.rel === 'stylesheet';

const forgetMissedStyles = (page: EventTarget): Observable<unknown> =>
  fromEvent(page, 'error', { capture: true }).pipe(
    map(({ target }) => target),
    filter(isStyleSheet),
    tap((link) => link.remove())
  );

export { forgetMissedStyles, loadsMissedIn, onlineIn, tellingMissedLoads, type WhenOnline, whenOnlineIn };
