import { lastValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { CategoryKey } from '../../../domain/categories';
import type { Where, Zone } from '../../../domain/zone';
import type { FindCategory } from './category-words';
import { type NamedCategory, namedCategory } from './named-category';

const CATEGORIES: Readonly<Record<string, CategoryKey>> = { boulangerie: 'bakeries' };

const findCategory: FindCategory = (query) => CATEGORIES[query];

const ZONE: Zone = {
  name: 'Bastille',
  center: { longitude: 2.369, latitude: 48.853 },
  bounds: { west: 2.36, south: 48.84, east: 2.38, north: 48.86 }
};

const namedOf = (query: string, where: Where | undefined): Promise<NamedCategory | undefined> =>
  lastValueFrom(
    namedCategory({ loadCategoryFinder: () => of(findCategory) })({
      wake: of(undefined),
      query: of(query),
      choice: of([]),
      where: of(where)
    })
  );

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
