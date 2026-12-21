import { catchError, concatMap, defer, EMPTY, fromEvent, merge, type Observable, of } from 'rxjs';
import type { InstallAppPorts, Offer } from '../../domain/install-app';
import { browserOf } from './this-browser';

type OfferEvent = {
  readonly prompt: () => Promise<unknown>;
};

type Host = EventTarget & {
  readonly navigator: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> & {
    readonly standalone?: boolean;
    readonly storage?: Pick<StorageManager, 'persist'>;
  };
  readonly matchMedia: (query: string) => Pick<MediaQueryList, 'matches'>;
};

const ANNOUNCEMENT = 'beforeinstallprompt';

const isOffer = (value: unknown): value is OfferEvent =>
  value instanceof Event && 'prompt' in value && typeof value.prompt === 'function';

const offerOf = (value: unknown): readonly Offer[] =>
  isOffer(value) ? [(): Observable<unknown> => defer(() => value.prompt()).pipe(catchError(() => EMPTY))] : [];

const installationInBrowser = (host: Host, keptOffer: string): InstallAppPorts => ({
  browser: () => browserOf(host.navigator, `on${ANNOUNCEMENT}` in host),
  isInstalledApp: () => host.navigator.standalone === true || host.matchMedia('(display-mode: standalone)').matches,
  keepData: () => defer(() => host.navigator.storage?.persist() ?? EMPTY).pipe(catchError(() => EMPTY)),
  offers: () =>
    merge(
      defer(() => of(Reflect.get(host, keptOffer))),
      fromEvent(host, ANNOUNCEMENT)
    ).pipe(concatMap(offerOf)),
  installs: () => fromEvent(host, 'appinstalled')
});

export { installationInBrowser };
