import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import type { ToDo } from '../../domain/to-do-nearby';
import { awayText, gainText, missingText, ratedText, ratingText } from './nearby.presenter';

const toDo = (missing: ToDo['missing'], points: number): ToDo => ({
  place: { id: 'a', name: 'Café A', coordinates: { latitude: 48.85, longitude: 2.35 } },
  missing,
  points,
  metres: 168
});

const LOCALE = getLocale;

const RATING_GIVEN = /^Votre note\u00a0: 4 /u;

beforeAll(() => {
  overwriteGetLocale(() => 'fr');
});

afterAll(() => {
  overwriteGetLocale(LOCALE);
});

describe('what is to do nearby, in French', () => {
  it('tells how far a place is after its name', () => {
    expect(awayText(toDo('hours', 5))).toBe(`Café A · 170${String.fromCodePoint(0x20_2f)}m`);
  });

  it('tells opening hours unknown', () => {
    expect(missingText(toDo('hours', 5))).toBe('Horaires inconnus');
  });

  it('tells a place without a review', () => {
    expect(missingText(toDo('review', 1))).toBe('Pas encore d’avis');
  });

  it('tells the points to earn', () => {
    expect(gainText(toDo('hours', 5))).toBe('+5');
  });

  it('tells one place rated', () => {
    expect(ratedText(1)).toBe('1\u00a0lieu noté');
  });

  it('tells no place rated in the singular', () => {
    expect(ratedText(0)).toBe('0\u00a0lieu noté');
  });

  it('tells several places rated', () => {
    expect(ratedText(5)).toBe('5\u00a0lieux notés');
  });

  it('tells the rating given, with a no-break space before the colon', () => {
    expect(ratingText(4)).toMatch(RATING_GIVEN);
  });
});
