import { describe, expect, it } from 'vitest';
import { categoryNamedIn } from './category-words';

describe('the examples the app offers', () => {
  it.each(['bakery open sunday', 'bakery on sunday', 'boulangerie ouverte dimanche', 'boulangerie le dimanche'])(
    'name the bakeries of Sunday: "%s"',
    (example) => {
      expect(categoryNamedIn(example, [])).toEqual({ category: 'bakeries', when: { kind: 'day', daysAhead: 0 } });
    }
  );

  it.each(['pizzeria open tonight', 'pizzeria ouverte ce soir'])('name the restaurants of the evening: "%s"', (example) => {
    expect(categoryNamedIn(example, [])).toEqual({
      category: 'restaurants',
      when: { kind: 'at', daysAhead: 0, minutes: 1200 }
    });
  });

  it.each(['nearest metro', 'métro le plus proche'])('name the Métro: "%s"', (example) => {
    expect(categoryNamedIn(example, [])).toEqual({ category: 'metro' });
  });

  it.each(['restaurant open tomorrow', 'restaurant ouvert demain'])('name the restaurants of tomorrow: "%s"', (example) => {
    expect(categoryNamedIn(example, [])).toEqual({ category: 'restaurants', when: { kind: 'day', daysAhead: 1 } });
  });
});

describe('an hour typed in English', () => {
  it.each([
    ['bar at 9pm', 1260],
    ['bar 9 pm', 1260],
    ['bar 9 p.m.', 1260],
    ['bar 9:30pm', 1290],
    ['bar 10:30 pm', 1350],
    ['bar 9am', 540],
    ['bar 12pm', 720],
    ['bar 12am', 0],
    ['bar 1am', 60],
    ['bar in the evening', 1200],
    ['bar late', 1380]
  ])('is read in "%s"', (query, minutes) => {
    expect(categoryNamedIn(query, [])?.when).toEqual({ kind: 'at', daysAhead: 0, minutes });
  });

  it.each(['bar 13pm', 'bar 0am', 'bar 9:60pm', 'bar 9pmx', 'bar x9pm', 'bar 123pm', 'bar 9 om'])(
    'is not read in "%s"',
    (query) => {
      expect(categoryNamedIn(query, [])).toBeUndefined();
    }
  );

  it('goes with a day', () => {
    expect(categoryNamedIn('restaurant tomorrow 8pm', [])?.when).toEqual({ kind: 'at', daysAhead: 1, minutes: 1200 });
  });

  it('leaves the words that follow', () => {
    expect(categoryNamedIn('bar 9 pm with a terrace', [])).toEqual({
      category: 'bars',
      when: { kind: 'at', daysAhead: 0, minutes: 1260 },
      criteria: ['terrace']
    });
  });
});

describe('a criterion typed in English', () => {
  it.each([
    ['bar with a terrace', 'terrace'],
    ['bar with terraces', 'terrace'],
    ['pizza takeaway', 'takeaway'],
    ['pizza to go', 'takeaway'],
    ['pizza to take away', 'takeaway'],
    ['bar with wheelchair access', 'wheelchair'],
    ['veggie restaurant', 'vegetarian']
  ])('is the filter it names in "%s"', (query, criterion) => {
    expect(categoryNamedIn(query, [])?.criteria).toEqual([criterion]);
  });

  it('is read after several leading words in French too', () => {
    expect(categoryNamedIn('bar avec une terrasse', [])?.criteria).toEqual(['terrace']);
  });

  it.each([
    ['a takeaway', 'fast-food'],
    ['the takeaway', 'fast-food'],
    ['la nuit', 'nightclubs']
  ])('leaves « %s » to its category, « %s »', (asked, category) => {
    expect(categoryNamedIn(asked, [])).toEqual({ category });
  });

  it('leaves « takeaway » alone to the fast food', () => {
    expect(categoryNamedIn('takeaway', [])).toEqual({ category: 'fast-food' });
  });
});

describe('a category named by an everyday English word', () => {
  it.each([
    ['eat', 'restaurants'],
    ['restaurant for lunch', 'restaurants'],
    ['dinner', 'restaurants'],
    ['drinks', 'bars'],
    ['sandwiches', 'fast-food'],
    ['shoe shop', 'clothes'],
    ['book', 'bookshops'],
    ['newspaper', 'newsagents'],
    ['flower', 'florists'],
    ['parcel', 'post-offices'],
    ['clinic', 'hospitals'],
    ['medicine', 'pharmacies'],
    ['art gallery', 'museums'],
    ['movie', 'cinemas'],
    ['theater', 'theatres'],
    ['shows', 'theatres'],
    ['climbing', 'gyms'],
    ['swimming', 'swimming-pools'],
    ['diesel', 'fuel'],
    ['hostel', 'hotels']
  ])('is offered for "%s"', (query, category) => {
    expect(categoryNamedIn(query, [])).toEqual({ category });
  });
});

describe('my places named in English', () => {
  it.each(['my places', 'my favourites', 'favorites', 'saved places', 'my lists'])('are named by "%s"', (query) => {
    expect(categoryNamedIn(query, [])).toEqual({ category: 'my-places' });
  });
});
