import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { updateInBrowser } from './update-in-browser';

type Browser = Parameters<typeof updateInBrowser>[0];

type Answered = ReturnType<Browser['fetch']>;

const emptyStorage = (): Browser['sessionStorage'] => {
  const kept = new Map<string, string>();
  return {
    getItem: (key): string | null => kept.get(key) ?? null,
    setItem: (key, value): void => {
      kept.set(key, value);
    }
  };
};

const browserWith = (others: Partial<Browser> = {}): Browser =>
  Object.assign(new EventTarget(), {
    navigator: { onLine: true },
    location: { pathname: '/fr', reload: (): void => undefined },
    performance: { now: (): number => 0 },
    sessionStorage: emptyStorage(),
    fetch: (): Answered => Promise.resolve({ ok: true }),
    ...others
  });

const refusing = (): never => {
  throw new Error('refused');
};

describe('the reload remembered by the tab', () => {
  it('is remembered the first time', () => {
    expect(updateInBrowser(browserWith(), '1.0.0').remembersReload()).toBe(true);
  });

  it('is refused the second time', () => {
    const { remembersReload } = updateInBrowser(browserWith(), '1.0.0');

    expect([remembersReload(), remembersReload()]).toEqual([true, false]);
  });

  it('is told apart for each version, even when an older one comes back', () => {
    const browser = browserWith();

    expect(['1.0.0', '1.1.0', '1.0.0'].map((version) => updateInBrowser(browser, version).remembersReload())).toEqual([
      true,
      true,
      false
    ]);
  });

  it.each<[string, Partial<Browser['sessionStorage']>]>([
    ['read', { getItem: refusing }],
    ['write', { setItem: refusing }]
  ])('is refused when the browser does not let the app %s', (_, refused) => {
    const browser = browserWith({ sessionStorage: { ...emptyStorage(), ...refused } });

    expect(updateInBrowser(browser, '1.0.0').remembersReload()).toBe(false);
  });

  it('is kept under a name of its own', () => {
    const browser = browserWith();
    updateInBrowser(browser, '1.0.0').remembersReload();

    expect(browser.sessionStorage.getItem('untracked-maps.reloaded-from.1.0.0')).toBe('true');
  });
});

describe('the time since the opening', () => {
  it('is counted from the load of the page', () => {
    const browser = browserWith({ performance: { now: (): number => 1200 } });

    expect(updateInBrowser(browser, '1.0.0').openedFor()).toBe(1200);
  });
});

describe('the network', () => {
  it('is followed as it goes and comes back', () => {
    const states = [true, false, true];
    const browser = browserWith({
      navigator: {
        get onLine(): boolean {
          return states.shift() === true;
        }
      }
    });
    const seen: boolean[] = [];
    updateInBrowser(browser, '1.0.0').online.subscribe((online) => {
      seen.push(online);
    });
    browser.dispatchEvent(new Event('offline'));
    browser.dispatchEvent(new Event('online'));

    expect(seen).toEqual([true, false, true]);
  });
});

describe('a missing file', () => {
  it('is told by the event of Vite', () => {
    const browser = browserWith();
    const told: string[] = [];
    updateInBrowser(browser, '1.0.0').missing.subscribe(() => {
      told.push('missing');
    });
    browser.dispatchEvent(new Event('vite:preloadError'));

    expect(told).toEqual(['missing']);
  });
});

describe('the site', () => {
  it.each<[string, Browser['fetch'], boolean]>([
    ['answers', (): Answered => Promise.resolve({ ok: true }), true],
    ['answers with an error', (): Answered => Promise.resolve({ ok: false }), false],
    ['cannot be reached', (): Answered => Promise.reject(new Error('offline')), false]
  ])('%s', async (_, fetch, answers) => {
    expect(await firstValueFrom(updateInBrowser(browserWith({ fetch }), '1.0.0').siteAnswers())).toBe(answers);
  });

  it('is asked for the page itself, past the cache of the browser', async () => {
    const asked: unknown[] = [];
    const browser = browserWith({
      fetch: (url, { cache, signal }) => {
        asked.push([url, cache, signal instanceof AbortSignal]);
        return Promise.resolve({ ok: true });
      }
    });
    await firstValueFrom(updateInBrowser(browser, '1.0.0').siteAnswers());

    expect(asked).toEqual([['/fr', 'reload', true]]);
  });
});

describe('the reload', () => {
  it('is the one of the browser', () => {
    const reloads: string[] = [];
    const location = {
      pathname: '/',
      reload: (): void => {
        reloads.push('reload');
      }
    };
    updateInBrowser(browserWith({ location }), '1.0.0').reload();

    expect(reloads).toEqual(['reload']);
  });
});
