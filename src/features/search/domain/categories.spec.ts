import { describe, expect, it } from 'vitest';
import { CATEGORY_KEYS, type CategoryChoice, type CategoryKey, CHIPS, kindsOf, nameGivenIn, rowOf } from './categories';
import type { PlaceKind } from './place';

const KINDS: readonly (readonly [CategoryKey, readonly PlaceKind[]])[] = [
  ['restaurants', ['restaurant']],
  ['cafes', ['cafe']],
  ['bars', ['bar']],
  ['fast-food', ['fast-food']],
  ['bakeries', ['bakery']],
  ['ice-cream', ['ice-cream']],
  ['chocolate', ['chocolate']],
  ['delis', ['deli']],
  ['nightclubs', ['nightclub']],
  ['groceries', ['supermarket']],
  ['markets', ['marketplace']],
  ['greengrocers', ['greengrocer']],
  ['cheese', ['cheese']],
  ['butchers', ['butcher']],
  ['wine', ['wine']],
  ['clothes', ['clothes', 'department-store']],
  ['bookshops', ['bookshop']],
  ['newsagents', ['newsagent']],
  ['florists', ['florist']],
  ['diy', ['diy']],
  ['phones', ['mobile-phone']],
  ['toys', ['toys']],
  ['stationery', ['stationery']],
  ['music', ['music']],
  ['cash-machines', ['atm']],
  ['banks', ['bank']],
  ['post-offices', ['post-office']],
  ['hairdressers', ['hairdresser']],
  ['beauty', ['beauty-salon']],
  ['opticians', ['optician']],
  ['laundries', ['laundry']],
  ['town-halls', ['townhall']],
  ['police', ['police']],
  ['coworking', ['coworking']],
  ['pharmacies', ['pharmacy']],
  ['doctors', ['doctor']],
  ['hospitals', ['hospital']],
  ['vets', ['veterinary']],
  ['pet-shops', ['pet-shop']],
  ['museums', ['museum']],
  ['monuments', ['monument', 'attraction']],
  ['cinemas', ['cinema']],
  ['theatres', ['theatre']],
  ['libraries', ['library']],
  ['places-of-worship', ['place-of-worship']],
  ['escape-games', ['escape-game']],
  ['parks', ['park', 'garden']],
  ['playgrounds', ['playground']],
  ['gyms', ['fitness-centre']],
  ['swimming-pools', ['swimming-pool']],
  ['cemeteries', ['cemetery']],
  ['metro', ['station']],
  ['bikes', ['bicycle']],
  ['fuel', ['fuel']],
  ['charging', ['charging-station']],
  ['car-parks', ['parking']],
  ['toilets', ['toilets']],
  ['drinking-water', ['drinking-water']],
  ['hotels', ['hotel']]
];

describe('categories', () => {
  it('are fifty-nine, besides « Mes lieux », which gathers no kind of place', () => {
    expect(CATEGORY_KEYS).toHaveLength(59);
  });

  it('start with restaurants, in the order of the former app', () => {
    expect(CATEGORY_KEYS[0]).toBe('restaurants');
  });

  it('end with hotels, in the order of the former app', () => {
    expect(CATEGORY_KEYS.at(-1)).toBe('hotels');
  });

  it.each(KINDS)('gather the places of %s of kinds %j', (category, kinds) => {
    expect(kindsOf(category)).toEqual(kinds);
  });
});

describe('chips of the categories', () => {
  it('are Mes lieux, restaurants, cafés, the Métro and pharmacies, in that order', () => {
    expect(CHIPS).toEqual(['my-places', 'restaurants', 'cafes', 'metro', 'pharmacies']);
  });
});

describe('a choice of categories', () => {
  const Choice: CategoryChoice = [
    { category: 'cafes', name: 'Mes cafés' },
    { category: 'bakeries', hidden: true, name: 'Pain' },
    { category: 'restaurants' }
  ];

  it('shows in its row the categories not hidden, in their order', () => {
    expect(rowOf(Choice).map(({ category }) => category)).toEqual(['cafes', 'restaurants']);
  });

  it('tells the name given to a category', () => {
    expect(nameGivenIn(Choice, 'cafes')).toBe('Mes cafés');
  });

  it('tells the name given to a hidden category', () => {
    expect(nameGivenIn(Choice, 'bakeries')).toBe('Pain');
  });

  it('tells no name for a category without one', () => {
    expect(nameGivenIn(Choice, 'restaurants')).toBeUndefined();
  });

  it('tells no name for a category it does not hold', () => {
    expect(nameGivenIn(Choice, 'hotels')).toBeUndefined();
  });
});
