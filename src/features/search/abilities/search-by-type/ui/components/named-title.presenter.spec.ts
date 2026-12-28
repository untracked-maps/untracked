import { describe, expect, it } from 'vitest';
import type { NamedCategory } from '../../domain/named-category';
import { askedDetailsOf, askedTitleOf, servedOf } from './named-title.presenter';

const WEDNESDAY = { weekday: 3, minutes: 900 };

const titled = (named: NamedCategory): string => askedTitleOf(named, 'Restaurants', WEDNESDAY);

describe('the title of a category asked with more', () => {
  it('says the moment asked', () => {
    expect(titled({ category: 'restaurants', when: { kind: 'now' } })).toBe('Restaurants open now');
  });

  it('says the dish before the category', () => {
    expect(titled({ category: 'restaurants', dish: 'italian' })).toBe('Italian restaurants');
  });

  it('says the category alone for a dish it cannot name', () => {
    expect(titled({ category: 'restaurants', dish: 'sushi' })).toBe('Restaurants');
  });

  it('says vegetarian before the category, and the other criteria after the moment', () => {
    expect(
      titled({ category: 'restaurants', when: { kind: 'day', daysAhead: 1 }, active: ['terrace', 'vegetarian', 'wheelchair'] })
    ).toBe('Vegetarian restaurants open tomorrow with a terrace, wheelchair accessible');
  });

  it('says vegetarian before the dish', () => {
    expect(titled({ category: 'restaurants', dish: 'italian', active: ['vegetarian'] })).toBe('Vegetarian Italian restaurants');
  });

  it('keeps the capitals of an abbreviation', () => {
    expect(askedTitleOf({ category: 'diy', active: ['vegetarian'] }, 'DIY', WEDNESDAY)).toBe('Vegetarian DIY');
  });

  it('keeps the name the visitor gave as they typed it', () => {
    expect(askedTitleOf({ category: 'restaurants', active: ['vegetarian'] }, 'Chez Paul', WEDNESDAY)).toBe(
      'Vegetarian Chez Paul'
    );
  });

  it('adds no capital to a name the visitor gave without one', () => {
    expect(askedTitleOf({ category: 'restaurants', when: { kind: 'now' } }, 'pizza', WEDNESDAY)).toBe('pizza open now');
  });

  it('says the criteria alone', () => {
    expect(titled({ category: 'restaurants', active: ['takeaway'] })).toBe('Restaurants with takeaway');
  });
});

describe('the title of a list of places that serve a dish', () => {
  it('says the dish before the category', () => {
    expect(servedOf('Restaurants', 'greek', 'restaurants')).toBe('Greek restaurants');
  });

  it('keeps the name of a list named by a search', () => {
    expect(servedOf('Paul', 'french', 'named')).toBe('French Paul');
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
