import {
  concat,
  EMPTY,
  endWith,
  ignoreElements,
  map,
  merge,
  NEVER,
  type Observable,
  of,
  startWith,
  switchMap,
  take
} from 'rxjs';
import type { Way } from './way';

type System = 'iphone' | 'ipad' | 'android' | 'computer';

type Browser = {
  readonly system: System;
  readonly name: 'safari' | 'brave' | 'firefox' | 'announcing' | 'embedded' | 'other';
};

type Offer = () => Observable<unknown>;

type Installation = {
  readonly way?: Way;
  readonly happened?: 'explained' | 'installed';
};

type InstallAppPorts = {
  readonly browser: () => Browser;
  readonly isInstalledApp: () => boolean;
  readonly keepData: () => Observable<unknown>;
  readonly offers: () => Observable<Offer>;
  readonly installs: () => Observable<unknown>;
};

type InstallAppInputs = {
  readonly asks: Observable<unknown>;
};

const NOTHING: Installation = {};

const APPLE_WAYS: Readonly<Partial<Record<Browser['name'], Way>>> = {
  safari: 'share button',
  other: 'share menu',
  embedded: 'open elsewhere'
};

const wayWithoutOffer = ({ system, name }: Browser): Way | undefined => {
  if (system === 'computer' || (system === 'android' && name === 'announcing')) {
    return undefined;
  }
  if (system === 'android') {
    return name === 'firefox' ? 'firefox menu' : 'open elsewhere';
  }
  return APPLE_WAYS[name] ?? 'open in safari';
};

const offered = (offer: Offer, asks: Observable<unknown>): Observable<Installation> =>
  asks.pipe(
    take(1),
    switchMap(() => offer().pipe(ignoreElements(), endWith(NOTHING))),
    startWith<Installation>({ way: 'browser window' })
  );

const explained = (way: Way | undefined, asks: Observable<unknown>): Observable<Installation> =>
  way === undefined
    ? of(NOTHING)
    : asks.pipe(
        map((): Installation => ({ way, happened: 'explained' })),
        startWith<Installation>({ way })
      );

const runningAsApp = ({ browser, keepData }: InstallAppPorts): Observable<Installation> =>
  concat(of(NOTHING), browser().name === 'firefox' ? EMPTY : keepData().pipe(ignoreElements()), NEVER);

const installApp =
  (ports: InstallAppPorts) =>
  ({ asks }: InstallAppInputs): Observable<Installation> =>
    ports.isInstalledApp()
      ? runningAsApp(ports)
      : merge(
          ports.offers().pipe(map((offer) => (): Observable<Installation> => offered(offer, asks))),
          ports.installs().pipe(map(() => (): Observable<Installation> => of({ happened: 'installed' })))
        ).pipe(
          startWith((): Observable<Installation> => explained(wayWithoutOffer(ports.browser()), asks)),
          switchMap((shown) => shown())
        );

export { type Browser, type InstallAppPorts, type Installation, installApp, type Offer, type System };
