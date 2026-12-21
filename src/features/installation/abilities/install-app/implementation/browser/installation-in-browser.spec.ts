import { firstValueFrom, lastValueFrom, type Observable, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { InstallAppPorts } from '../../domain/install-app';
import { installationInBrowser } from './installation-in-browser';

const KEPT_OFFER = 'keptOffer';

const SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';

const CHROME =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';

type Navigating = {
  readonly userAgent?: string;
  readonly standalone?: boolean;
  readonly storage?: Pick<StorageManager, 'persist'>;
};

type Opened = { readonly host: EventTarget; readonly ports: InstallAppPorts };

const opened = (navigating: Navigating = {}, others: object = {}, displayed = 'browser'): Opened => {
  const host = Object.assign(new EventTarget(), {
    navigator: { userAgent: SAFARI, maxTouchPoints: 5, ...navigating },
    matchMedia: (query: string) => ({ matches: query === `(display-mode: ${displayed})` }),
    ...others
  });
  return { host, ports: installationInBrowser(host, KEPT_OFFER) };
};

const announcement = (prompt: unknown): Event => Object.assign(new Event('beforeinstallprompt'), { prompt });

const allOf = <T>(values: Observable<T>): Promise<readonly T[]> => lastValueFrom(values.pipe(toArray()));

const answersOf = async (prompt: () => unknown): Promise<readonly unknown[]> => {
  const offer = await firstValueFrom(opened({}, { [KEPT_OFFER]: announcement(prompt) }).ports.offers());
  return allOf(offer());
};

describe('the installation in the browser', () => {
  it('names the browser', () => {
    expect(opened().ports.browser()).toEqual({ system: 'iphone', name: 'safari' });
  });

  it('knows a browser that announces the installation', () => {
    const { ports } = opened({ userAgent: CHROME }, { onbeforeinstallprompt: undefined });

    expect(ports.browser().name).toBe('announcing');
  });

  it.each([
    ['in a tab', {}, 'browser', false],
    ['as an app', {}, 'standalone', true],
    ['from the home screen of an iPhone', { standalone: true }, 'browser', true],
    ['in Safari on an iPhone', { standalone: false }, 'browser', false]
  ])('knows whether the app runs %s', (_, navigating, displayed, installed) => {
    expect(opened(navigating, {}, displayed).ports.isInstalledApp()).toBe(installed);
  });

  it('tells when the browser has installed the app', () => {
    const { host, ports } = opened();
    const told: string[] = [];
    ports.installs().subscribe(() => {
      told.push('installed');
    });
    host.dispatchEvent(new Event('appinstalled'));

    expect(told).toEqual(['installed']);
  });
});

describe('the data of the installed app', () => {
  it('is kept by the browser when it agrees', async () => {
    expect(await allOf(opened({ storage: { persist: async () => true } }).ports.keepData())).toEqual([true]);
  });

  it.each([
    ['cannot keep it', {}],
    ['fails', { storage: { persist: () => Promise.reject(new Error('no')) } }]
  ])('stays as it is when the browser %s', async (_, navigating) => {
    expect(await allOf(opened(navigating).ports.keepData())).toEqual([]);
  });
});

describe('the offer of the browser', () => {
  it('is the one kept before the app started', async () => {
    expect(await answersOf(async () => 'accepted')).toEqual(['accepted']);
  });

  it('says nothing when its window cannot open', async () => {
    expect(await answersOf(() => Promise.reject(new Error('already used')))).toEqual([]);
  });

  it('is also the one announced later', () => {
    const { host, ports } = opened();
    const told: string[] = [];
    ports.offers().subscribe(() => {
      told.push('offer');
    });
    host.dispatchEvent(announcement(() => undefined));

    expect(told).toEqual(['offer']);
  });

  it.each([
    ['nothing', undefined],
    ['an event that opens nothing', new Event('beforeinstallprompt')],
    ['an event whose window is not a function', announcement('window')],
    ['something else than an event', { prompt: () => undefined }]
  ])('is not %s', (_, kept) => {
    const told: string[] = [];
    opened({}, { [KEPT_OFFER]: kept })
      .ports.offers()
      .subscribe(() => {
        told.push('offer');
      });

    expect(told).toEqual([]);
  });
});
