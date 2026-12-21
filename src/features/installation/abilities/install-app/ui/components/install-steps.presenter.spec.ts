import { afterEach, describe, expect, it } from 'vitest';
import { overwriteGetLocale } from '#i18n/runtime';
import { guideOf } from './install-steps.presenter';

const inFrench = (): void => overwriteGetLocale(() => 'fr');

const inEnglish = (): void => overwriteGetLocale(() => 'en');

afterEach(inEnglish);

const TOUCH_THE_MENU = /^Touchez \*le menu\s⋮\*$/u;

const linesOf = (...asked: Parameters<typeof guideOf>): readonly string[] | undefined =>
  guideOf(...asked)?.steps.map((step) => step.map(({ text, strong }) => (strong ? `*${text}*` : text)).join(''));

describe('the steps to install the app', () => {
  it('name the button to share of Safari', () => {
    inEnglish();

    expect(linesOf('share button', 'iphone')).toEqual([
      'Touch *Share* (in the ••• or ≡ menu if you do not see it)',
      'Touch *View More*',
      'Choose *Add to Home Screen*, then *Add*'
    ]);
  });

  it('name the menu of another browser on an iPhone', () => {
    inEnglish();

    expect(linesOf('share menu', 'iphone')?.[0]).toBe('Touch *Share* (in the ⋯ or ≡ menu if you do not see it)');
  });

  it('are two in Firefox', () => {
    inEnglish();

    expect(linesOf('firefox menu', 'android')?.slice(1)).toEqual(['Choose *Install* (or “Add app to home screen”)']);
  });

  it('name the menu of Firefox in French', () => {
    inFrench();

    expect(linesOf('firefox menu', 'android')?.[0]).toMatch(TOUCH_THE_MENU);
  });

  it.each(['browser window', undefined] as const)('are none when the way is: %s', (way) => {
    expect(guideOf(way, 'android')).toBeUndefined();
  });
});

describe('the window of the steps', () => {
  it.each([
    ['share button', 'iphone', 'Install on the iPhone', 'Three steps, only once.', true],
    ['share menu', 'iphone', 'Install on the iPhone', 'Three steps, only once.', true],
    ['share button', 'ipad', 'Install the app', 'Three steps, only once.', true],
    ['firefox menu', 'android', 'Install from Firefox', 'Two steps, only once.', false]
  ] as const)('for %s on %s is « %s »', (...[way, system, title, subtitle, losesPlaces]) => {
    inEnglish();

    expect(guideOf(way, system)).toMatchObject({ title, subtitle, losesPlaces });
  });

  it.each([
    ['open in safari', 'To install the app on the iPhone, open this page in Safari, then touch Install.'],
    ['open elsewhere', 'To install the app, open this page in Chrome or Firefox, then touch Install.']
  ] as const)('only sends elsewhere to %s', (way, elsewhere) => {
    inEnglish();

    expect(guideOf(way, 'iphone')).toEqual({ title: 'Install the app', steps: [], elsewhere, losesPlaces: false });
  });
});
