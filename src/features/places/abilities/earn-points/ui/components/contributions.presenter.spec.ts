import { afterEach, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import type { Contributions } from '../../domain/my-contributions';
import { countersOf, levelOfText, pointsText, scaleOf, stillText, summaryText } from './contributions.presenter';

const LOCALE = getLocale;

const NO_BREAK = '\u00a0';

const SHOWN: Contributions = {
  total: 5,
  level: 'ferryman',
  progress: { level: 'lookout', missing: 15, share: 0 },
  counts: { review: 6, report: 2, correction: 1, hours: 0 },
  badges: [],
  fresh: false
};

afterEach(() => {
  overwriteGetLocale(LOCALE);
});

describe('the summary of « Mes contributions »', () => {
  it('in French reads the level, then the number of reviews', () => {
    overwriteGetLocale(() => 'fr');
    expect(summaryText(SHOWN)).toBe(`Passeur · 6${NO_BREAK}avis`);
  });

  it('without a level says so', () => {
    expect(summaryText({ ...SHOWN, level: undefined, total: 0 })).toBe('No level yet');
  });
});

describe('the level card', () => {
  it.each([
    { level: 'scout', text: 'Level 1 of 4' },
    { level: 'lighthouse', text: 'Level 4 of 4' }
  ] as const)('tells $text', ({ level, text }) => {
    expect(levelOfText(level)).toBe(text);
  });

  it.each([
    { total: 1, text: '1 point' },
    { total: 6, text: '6 points' }
  ])('counts $text', ({ total, text }) => {
    expect(pointsText(total)).toBe(text);
  });

  it('counts no point in the singular in French', () => {
    overwriteGetLocale(() => 'fr');
    expect(pointsText(0)).toBe(`0${NO_BREAK}point`);
  });

  it.each([
    { missing: 1, text: '1 more point to become Lookout' },
    { missing: 14, text: '14 more points to become Lookout' }
  ])('tells $text', ({ missing, text }) => {
    expect(stillText({ level: 'lookout', missing, share: 0 })).toBe(text);
  });

  it('in French reads Encore, the points missing and the next level', () => {
    overwriteGetLocale(() => 'fr');
    expect(stillText({ level: 'lookout', missing: 14, share: 0 })).toBe(`Encore 14${NO_BREAK}points pour devenir Vigie`);
  });
});

describe('the counters', () => {
  it('count reviews, corrections, opening hours and reports', () => {
    expect(countersOf(SHOWN).map(({ count, label }) => `${String(count)} ${label}`)).toStrictEqual([
      '6 reviews',
      '1 correction',
      '0 opening hours',
      '2 reports'
    ]);
  });

  it('read one of each kind', () => {
    expect(
      countersOf({ ...SHOWN, counts: { review: 1, report: 1, correction: 1, hours: 1 } }).map(({ label }) => label)
    ).toStrictEqual(['review', 'correction', 'opening hours', 'report']);
  });
});

describe('the counters of a visitor who gave nothing yet', () => {
  it('are in the singular in French', () => {
    overwriteGetLocale(() => 'fr');
    expect(
      countersOf({ ...SHOWN, counts: { review: 0, report: 0, correction: 0, hours: 0 } }).map(({ label }) => label)
    ).toStrictEqual(['avis', 'correction', 'horaires', 'signalement']);
  });
});

describe('the scale', () => {
  it('lists what each contribution earns', () => {
    expect(scaleOf().map(({ text, gain }) => `${text} ${gain}`)).toStrictEqual([
      'Give a review +1',
      'Report a problem +2',
      'Correct some information +3',
      'Add opening hours +5'
    ]);
  });
});
