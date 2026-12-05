import { describe, expect, it } from 'vitest';
import type { CategoryKey } from '../../../domain/categories';
import { categoryNamedIn } from './category-words';
import CATEGORY_WORDS from './category-words.json' with { type: 'json' };

const PHRASES: readonly (readonly [string, string])[] = Object.entries(CATEGORY_WORDS.categories).flatMap(
  ([category, phrases]) => phrases.map((phrase): readonly [string, string] => [phrase, category])
);

const CATEGORIES_NAMED: readonly (readonly [string, CategoryKey])[] = [
  ['bakery', 'bakeries'],
  ['bakeries', 'bakeries'],
  ['boulangerie', 'bakeries'],
  ['Boulangeries', 'bakeries'],
  ['pharmacy', 'pharmacies'],
  ['pharmacie', 'pharmacies'],
  ['pizza', 'restaurants'],
  ['resto', 'restaurants'],
  ['manger', 'restaurants'],
  ['hopital', 'hospitals'],
  ['HÔPITAUX', 'hospitals'],
  ['eglise', 'places-of-worship'],
  ['salon de coiffure', 'hairdressers'],
  ['salon coiffure', 'hairdressers'],
  ['salon de beauté', 'beauty'],
  ['Bureau de poste', 'post-offices'],
  ['la poste', 'post-offices'],
  ['post office', 'post-offices'],
  ['car park', 'car-parks'],
  ['jardin', 'parks'],
  ['grand magasin', 'clothes'],
  ['site touristique', 'monuments'],
  ['place of worship', 'places-of-worship'],
  ['dab', 'cash-machines'],
  ['retirer', 'cash-machines'],
  ['wc', 'toilets'],
  ['fleuriste', 'florists'],
  ['glaces', 'ice-cream'],
  ['primeurs', 'greengrocers'],
  ['vétérinaire', 'vets'],
  ['escape game', 'escape-games'],
  ['piscine', 'swimming-pools']
];

const FIRST_IN_ORDER: readonly (readonly [string, CategoryKey])[] = [
  ['station', 'metro'],
  ['station service', 'fuel'],
  ['station de recharge', 'charging'],
  ['boire', 'bars'],
  ['nuit', 'nightclubs'],
  ['jeux', 'playgrounds'],
  ['salon', 'hairdressers'],
  ['eau', 'drinking-water']
];

const FILLED_QUERIES: readonly (readonly [string, CategoryKey])[] = [
  ['pharmacie la plus proche', 'pharmacies'],
  ['boulangerie près de chez moi', 'bakeries'],
  ['the nearest pharmacy', 'pharmacies'],
  ['bakeries near me', 'bakeries'],
  ["l'hôpital", 'hospitals'],
  ['un café à côté', 'cafes'],
  ['pharmacie ouverte autour de moi', 'pharmacies'],
  ['toy shop', 'toys'],
  ['fruits et légumes', 'greengrocers'],
  ['  Restaurants   proches ', 'restaurants']
];

const NOT_CATEGORIES: readonly string[] = [
  'carpark',
  'boulangerie garcia',
  'tour eiffel',
  'bar restaurant',
  'près de moi',
  '',
  'boulang',
  'shop',
  'école',
  'hôtel de ville'
];

describe('category named in a query', () => {
  it.each(CATEGORIES_NAMED)('is found in "%s"', (query, category) => {
    expect(categoryNamedIn(query, [])?.category).toBe(category);
  });

  it.each(FIRST_IN_ORDER)('is the first whose words hold every word of "%s"', (query, category) => {
    expect(categoryNamedIn(query, [])?.category).toBe(category);
  });

  it.each(FILLED_QUERIES)('is found among filler words in "%s"', (query, category) => {
    expect(categoryNamedIn(query, [])?.category).toBe(category);
  });

  it.each(NOT_CATEGORIES)('is none in "%s"', (query) => {
    expect(categoryNamedIn(query, [])).toBeUndefined();
  });
});

describe('vocabulary of categories', () => {
  it.each(PHRASES)('names its own category with "%s"', (phrase, category) => {
    expect(categoryNamedIn(phrase, [])?.category).toBe(category);
  });
});

describe('category named in a query, with the choice of the visitor', () => {
  it('is first a category of the row, in its order', () => {
    expect(categoryNamedIn('station', [{ category: 'cafes' }, { category: 'charging' }, { category: 'fuel' }])?.category).toBe(
      'charging'
    );
  });

  it('is not a hidden category before the others', () => {
    expect(categoryNamedIn('station', [{ category: 'charging', hidden: true }])?.category).toBe('metro');
  });

  it('is found under the name the visitor gave it', () => {
    expect(categoryNamedIn('repairs', [{ category: 'cafes', name: 'Mes repairs' }])?.category).toBe('cafes');
  });

  it('is still found under its own words once named', () => {
    expect(categoryNamedIn('café', [{ category: 'cafes', name: 'Mes repairs' }])?.category).toBe('cafes');
  });

  it('is found under the name given to a hidden category', () => {
    expect(categoryNamedIn('repairs', [{ category: 'cafes', name: 'Mes repairs', hidden: true }])?.category).toBe('cafes');
  });

  it('is not found by the filler words of its name', () => {
    expect(categoryNamedIn('près', [{ category: 'cafes', name: 'Près de moi' }])).toBeUndefined();
  });

  it('gives no other category the name given to one', () => {
    expect(categoryNamedIn('repairs bar', [{ category: 'cafes', name: 'Mes repairs' }])).toBeUndefined();
  });
});

describe('my places named in a query', () => {
  it('are named by their words alone', () => {
    expect(categoryNamedIn('mes favoris', [])).toStrictEqual({ category: 'my-places' });
  });

  it('are named by the name the visitor gave them', () => {
    expect(categoryNamedIn('Mes coins', [{ category: 'my-places', name: 'Mes coins' }])).toStrictEqual({
      category: 'my-places'
    });
  });

  it('are not named with a moment', () => {
    expect(categoryNamedIn('favoris ouverts', [])).toBeUndefined();
  });

  it('are not named with a criterion', () => {
    expect(categoryNamedIn('favoris avec terrasse', [])).toBeUndefined();
  });

  it('come before the other places named by the same word', () => {
    expect(categoryNamedIn('lieux', [])?.category).toBe('my-places');
  });

  it('leave a category named by more words', () => {
    expect(categoryNamedIn('lieux de culte', [])?.category).toBe('places-of-worship');
  });
});
