import { lastValueFrom, type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Where, Zone } from '../../../domain/zone';
import type { FindCategory, Request } from './category-words';
import { type Named, namedCategory } from './named-category';

const ZONE: Zone = {
  name: 'Bastille',
  center: { longitude: 2.369, latitude: 48.853 },
  bounds: { west: 2.36, south: 48.84, east: 2.38, north: 48.86 }
};

const REQUESTS: Readonly<Record<string, Request>> = {
  boulangerie: { category: 'bakeries' },
  favoris: { category: 'my-places' }
};

const findCategory: FindCategory = (query) => REQUESTS[query];

const namedOf = (query: string, where: Where | undefined): Promise<Named | undefined> =>
  lastValueFrom(
    namedCategory({ loadCategoryFinder: () => of(findCategory) })({
      wake: of(undefined),
      query: of(query),
      choice: of([]),
      where: of(where)
    })
  );

describe('my places named', () => {
  it('are my places alone', async () => {
    expect(await namedOf('favoris', undefined)).toStrictEqual({ category: 'my-places' });
  });

  it('are not named with a zone', async () => {
    expect(await namedOf('favoris bastille', { what: 'favoris', zone: ZONE })).toBeUndefined();
  });
});

describe('category named with a zone', () => {
  it('is the category of what the visitor looks for, in the zone', async () => {
    expect(await namedOf('boulangerie bastille', { what: 'boulangerie', zone: ZONE })).toEqual({
      category: 'bakeries',
      zone: ZONE
    });
  });

  it('is the category around the map, when the place is not known', async () => {
    expect(await namedOf('boulangerie à rennes', { what: 'boulangerie', unknown: 'rennes' })).toEqual({
      category: 'bakeries',
      unknown: 'rennes'
    });
  });

  it('is the category alone, when every word names it', async () => {
    expect(await namedOf('boulangerie', { what: 'boulangerie', unknown: 'rennes' })).toEqual({ category: 'bakeries' });
  });

  it('is none when what the visitor looks for names no category', async () => {
    expect(
      await lastValueFrom(
        namedCategory({ loadCategoryFinder: () => of(findCategory) })({
          wake: of(undefined),
          query: of('garcia bastille'),
          choice: of([]),
          where: of({ what: 'garcia', zone: ZONE })
        })
      )
    ).toBeUndefined();
  });
});

const NATION: Zone = { ...ZONE, name: 'Nation' };

const WHERE: Readonly<Record<string, Where>> = {
  b: { what: 'boulangerie', zone: ZONE },
  n: { what: 'boulangerie', zone: NATION },
  r: { what: 'boulangerie', unknown: 'rennes' },
  m: { what: 'boulangerie', unknown: 'malo' }
};

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const namedAlong = (where: Observable<Where | undefined>): Observable<Named | undefined> =>
  namedCategory({ loadCategoryFinder: () => of(findCategory) })({
    wake: of(undefined),
    query: of('boulangerie dans la zone'),
    choice: of([]),
    where
  });

describe('category named along the zones', () => {
  it('is told again when the zone changes', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(namedAlong(hot('-b-n', WHERE))).toBe('ub-n', {
        u: undefined,
        b: { category: 'bakeries', zone: ZONE },
        n: { category: 'bakeries', zone: NATION }
      });
    });
  });

  it('is told again when the unknown place changes', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(namedAlong(hot('-r-m', WHERE))).toBe('ur-m', {
        u: undefined,
        r: { category: 'bakeries', unknown: 'rennes' },
        m: { category: 'bakeries', unknown: 'malo' }
      });
    });
  });

  it('is told once while the zone stays', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(namedAlong(hot('-b-b', WHERE))).toBe('ub', { u: undefined, b: { category: 'bakeries', zone: ZONE } });
    });
  });
});
