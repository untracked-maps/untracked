import { describe, expect, it } from 'vitest';
import type { NamedCategory } from '../../domain/named-category';
import { askedDetailsOf, askedTitleOf, isAsked } from './named-title.presenter';

const WEDNESDAY = { weekday: 3, minutes: 900 };

const titled = (named: NamedCategory): string => askedTitleOf(named, 'Restaurants', WEDNESDAY);

describe('the title of a category asked with more', () => {
  it('says the moment asked', () => {
    expect(titled({ category: 'restaurants', when: { kind: 'now' } })).toBe('Restaurants open now');
  });

  it('says the dish before the category', () => {
    expect(titled({ category: 'restaurants', dish: 'italian' })).toBe('Italian Restaurants');
  });

  it('says the category alone for a dish it cannot name', () => {
    expect(titled({ category: 'restaurants', dish: 'sushi' })).toBe('Restaurants');
  });

  it('says vegetarian after the category, and the other criteria after the moment', () => {
    expect(
      titled({ category: 'restaurants', when: { kind: 'day', daysAhead: 1 }, active: ['terrace', 'vegetarian', 'wheelchair'] })
    ).toBe('Restaurants vegetarian open tomorrow with a terrace, wheelchair accessible');
  });

  it('says the criteria alone', () => {
    expect(titled({ category: 'restaurants', active: ['takeaway'] })).toBe('Restaurants with takeaway');
  });
});

describe('a category asked with more', () => {
  it('is asked with a moment', () => {
    expect(isAsked({ category: 'cafes', when: { kind: 'now' } })).toBe(true);
  });

  it('is asked with criteria', () => {
    expect(isAsked({ category: 'cafes', active: [] })).toBe(true);
  });

  it('is asked with a dish', () => {
    expect(isAsked({ category: 'restaurants', dish: 'thai' })).toBe(true);
  });

  it('is not asked with the category alone', () => {
    expect(isAsked({ category: 'cafes' })).toBe(false);
  });
});

describe('the details of a category asked with more', () => {
  it('say the hours are those known when a moment is asked', () => {
    expect(askedDetailsOf({ category: 'cafes', when: { kind: 'now' } }, 'Bastille')).toBe('Bastille · from the known hours');
  });

  it('say the place alone with no moment', () => {
    expect(askedDetailsOf({ category: 'cafes', active: ['terrace'] }, 'Bastille')).toBe('Bastille');
  });
});
