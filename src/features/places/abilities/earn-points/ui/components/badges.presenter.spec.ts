import { afterEach, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import { type BadgeProgress, badgesOf } from '../../domain/badges';
import { badgeName, stateText, thanksText, toldText } from './badges.presenter';

const LOCALE = getLocale;

const NO_BREAK = '\u00a0';

const progress = (badge: BadgeProgress['badge'], count: number, goal: number): BadgeProgress => ({
  badge,
  count,
  goal,
  earned: count === goal
});

afterEach(() => {
  overwriteGetLocale(LOCALE);
});

describe('a badge', () => {
  it('bears its name', () => {
    expect(badgesOf([]).map(({ badge }) => badgeName(badge))).toStrictEqual([
      'Keeper of hours',
      'Sentinel',
      'Neighbourhood mapmaker',
      'Gourmet',
      'Explorer',
      'Local',
      'Culture',
      'Coffee break',
      'Night owl'
    ]);
  });

  it('in French, the guardian is called Gardien des horaires', () => {
    overwriteGetLocale(() => 'fr');
    expect(badgeName('guardian')).toBe('Gardien des horaires');
  });

  it.each([
    { badge: 'guardian', text: '4 / 10 opening hours' },
    { badge: 'sentinel', text: '4 / 10 reports' },
    { badge: 'cartographer', text: '4 / 10 places corrected' },
    { badge: 'gourmet', text: '4 / 10 restaurants' },
    { badge: 'explorer', text: '4 / 10 cities' },
    { badge: 'neighbourhood', text: '4 / 10 reviews in one neighbourhood' },
    { badge: 'culture', text: '4 / 10 museums or venues' },
    { badge: 'coffee', text: '4 / 10 cafés' },
    { badge: 'night', text: '4 / 10 bars' }
  ] as const)('on its way to $badge reads $text', ({ badge, text }) => {
    expect(stateText(progress(badge, 4, 10))).toBe(text);
  });

  it('in French counts with no break between a number and its name', () => {
    overwriteGetLocale(() => 'fr');
    expect(stateText(progress('guardian', 4, 10))).toBe(`4${NO_BREAK}/${NO_BREAK}10${NO_BREAK}horaires`);
  });

  it('earned reads Earned', () => {
    expect(stateText(progress('gourmet', 10, 10))).toBe('Earned');
  });

  it('earned in an arrondissement tells which', () => {
    overwriteGetLocale(() => 'fr');
    expect(stateText({ ...progress('neighbourhood', 5, 5), area: { city: 'Paris', arrondissement: 11 } })).toBe(
      `Obtenu · 11e${NO_BREAK}arr.`
    );
  });

  it('earned in the first arrondissement reads it in French', () => {
    overwriteGetLocale(() => 'fr');
    expect(stateText({ ...progress('neighbourhood', 5, 5), area: { city: 'Paris', arrondissement: 1 } })).toBe(
      `Obtenu · 1er${NO_BREAK}arr.`
    );
  });

  it('earned in a city without arrondissements tells the city', () => {
    expect(stateText({ ...progress('neighbourhood', 5, 5), area: { city: 'Rennes' } })).toBe('Earned · Rennes');
  });

  it('on its way does not tell its area', () => {
    expect(stateText({ ...progress('neighbourhood', 2, 5), area: { city: 'Rennes' } })).toBe(
      '2 / 5 reviews in one neighbourhood'
    );
  });
});

describe('the badge told after sending', () => {
  it('on its way bears its name and its count', () => {
    expect(toldText({ status: 'progress', progress: progress('guardian', 4, 10) })).toBe(
      'Keeper of hours · 4 / 10 opening hours'
    );
  });

  it('earned announces the badge', () => {
    overwriteGetLocale(() => 'fr');
    expect(toldText({ status: 'earned', progress: progress('sentinel', 5, 5) })).toBe(
      `Badge «${NO_BREAK}Sentinelle${NO_BREAK}»`
    );
  });

  it.each([
    { badge: 'guardian', goal: 10, text: '10 opening hours added or corrected.' },
    { badge: 'sentinel', goal: 5, text: '5 problems reported: thank you!' },
    { badge: 'cartographer', goal: 10, text: '10 places corrected: thank you!' }
  ] as const)('earned thanks for $badge', ({ badge, goal, text }) => {
    expect(thanksText(progress(badge, goal, goal))).toBe(text);
  });

  it('earned by a review thanks for nothing', () => {
    expect(thanksText(progress('gourmet', 10, 10))).toBeUndefined();
  });
});
