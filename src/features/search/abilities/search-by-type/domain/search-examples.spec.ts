import { type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { CategoryChoice, CategoryKey } from '../../../domain/categories';
import type { Where } from '../../../domain/zone';
import type { FindCategory } from './category-words';
import { searchExamples } from './search-examples';

const CATEGORIES: Readonly<Record<string, CategoryKey>> = {
  'métro le plus proche': 'metro',
  'pharmacie de garde': 'pharmacies'
};

const findCategory: FindCategory = (query, choice) => {
  const category = choice.find(({ name }) => name === query)?.category ?? CATEGORIES[query];
  return category === undefined || category === 'my-places' ? undefined : { category };
};

const EXAMPLES: readonly string[] = ['métro le plus proche', 'boulangerie ouverte dimanche', 'pharmacie de garde'];

const KEPT: Readonly<Record<string, boolean>> = { t: true, f: false };

type Helpers = Pick<Parameters<Parameters<TestScheduler['run']>[0]>[0], 'hot' | 'cold'>;

type Inputs = {
  readonly wake?: string;
  readonly recents: string;
  readonly examples?: readonly string[];
  readonly choice?: CategoryChoice;
  readonly finder?: string;
  readonly where?: Where;
};

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const examplesOf =
  ({ hot, cold }: Helpers) =>
  ({ wake = 'w', recents, examples = EXAMPLES, choice = [], finder = 'f', where }: Inputs): Observable<readonly string[]> =>
    searchExamples({
      loadCategoryFinder: (): Observable<FindCategory> => cold(finder, { f: findCategory }),
      ...(where === undefined ? {} : { loadWhereFinder: () => cold('f', { f: () => where }) })
    })(examples)({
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
      helpers.expectObservable(examplesOf(helpers)({ recents: 't' })).toBe('(nn)', { n: [] });
    });
  });

  it('come back once the recent places are cleared', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(examplesOf(helpers)({ recents: 't----f' }))
        .toBe('(nn)-e', { n: [], e: ['métro le plus proche', 'pharmacie de garde'] });
    });
  });

  it('are none before the search wakes', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(examplesOf(helpers)({ wake: '---', recents: 'f' })).toBe('n', { n: [] });
    });
  });

  it('are none when the words of the categories cannot be loaded', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(examplesOf(helpers)({ recents: 'f', finder: '#' })).toBe('(nn)', { n: [] });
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

  it('follow the names the visitor gives the categories', () => {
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

  it('include a request naming a category in a zone', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(
          examplesOf(helpers)({
            recents: 'f',
            examples: ['pharmacie de garde à montmartre'],
            where: { what: 'pharmacie de garde', unknown: 'montmartre' }
          })
        )
        .toBe('(nne)', { n: [], e: ['pharmacie de garde à montmartre'] });
    });
  });

  it('leave out a request whose zone holds no category', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(
          examplesOf(helpers)({
            recents: 'f',
            examples: ['garcia à montmartre'],
            where: { what: 'garcia', unknown: 'montmartre' }
          })
        )
        .toBe('(nnn)', { n: [] });
    });
  });
});
