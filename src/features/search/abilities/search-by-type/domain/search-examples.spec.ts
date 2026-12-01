import { type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { CategoryChoice, CategoryKey } from '../../../domain/categories';
import type { FindCategory } from './category-words';
import { searchExamples } from './search-examples';

const CATEGORIES: Readonly<Record<string, CategoryKey>> = {
  'métro le plus proche': 'metro',
  'pharmacie de garde': 'pharmacies'
};

const findCategory: FindCategory = (query, choice) => choice.find(({ name }) => name === query)?.category ?? CATEGORIES[query];

const EXAMPLES: readonly string[] = ['métro le plus proche', 'boulangerie ouverte dimanche', 'pharmacie de garde'];

const KEPT: Readonly<Record<string, boolean>> = { t: true, f: false };

type Helpers = Pick<Parameters<Parameters<TestScheduler['run']>[0]>[0], 'hot' | 'cold'>;

type Inputs = {
  readonly wake?: string;
  readonly recents: string;
  readonly examples?: readonly string[];
  readonly choice?: CategoryChoice;
  readonly finder?: string;
};

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const examplesOf =
  ({ hot, cold }: Helpers) =>
  ({ wake = 'w', recents, examples = EXAMPLES, choice = [], finder = 'f' }: Inputs): Observable<readonly string[]> =>
    searchExamples({ loadCategoryFinder: (): Observable<FindCategory> => cold(finder, { f: findCategory }) })(examples)({
      wake: hot(wake, { w: undefined }),
      choice: of(choice),
      recentsKept: hot(recents, KEPT)
    });

describe('examples of the search field', () => {
  it('are those that name a category', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(examplesOf(helpers)({ recents: 'f' }))
        .toBe('(ne)', { n: [], e: ['métro le plus proche', 'pharmacie de garde'] });
    });
  });

  it('are none while a place is recent', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(examplesOf(helpers)({ recents: 't' })).toBe('n', { n: [] });
    });
  });

  it('come back once the recent places are cleared', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(examplesOf(helpers)({ recents: 't-f' }))
        .toBe('n-e', { n: [], e: ['métro le plus proche', 'pharmacie de garde'] });
    });
  });

  it('are none before the search wakes', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(examplesOf(helpers)({ wake: '---', recents: 'f' })).toBe('n', { n: [] });
    });
  });

  it('are none when the words of the categories cannot be loaded', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(examplesOf(helpers)({ recents: 'f', finder: '#' })).toBe('n', { n: [] });
    });
  });

  it('include a request naming a category by the name the visitor gave it', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(
          examplesOf(helpers)({
            recents: 'f',
            examples: ['mes repairs'],
            choice: [{ category: 'cafes', name: 'mes repairs' }]
          })
        )
        .toBe('(ne)', { n: [], e: ['mes repairs'] });
    });
  });

  it('are told once while they stay the same', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(examplesOf(helpers)({ recents: 'f-f' }))
        .toBe('(ne)', { n: [], e: ['métro le plus proche', 'pharmacie de garde'] });
    });
  });

  it('are told again when they change for as many others', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(
          searchExamples({ loadCategoryFinder: (): Observable<FindCategory> => helpers.cold('f', { f: findCategory }) })([
            'mes cafés',
            'mes bars'
          ])({
            wake: helpers.hot('w', { w: undefined }),
            choice: helpers.hot('a----b', {
              a: [{ category: 'cafes', name: 'mes cafés' }],
              b: [{ category: 'cafes', name: 'mes bars' }]
            }),
            recentsKept: helpers.hot('f', KEPT)
          })
        )
        .toBe('(na)-b', { n: [], a: ['mes cafés'], b: ['mes bars'] });
    });
  });
});
