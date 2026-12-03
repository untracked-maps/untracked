import { lastValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Zone } from '../../../domain/zone';
import { categoryNamedIn, type FindCategory, type Request } from './category-words';
import { type NamedCategory, namedCategory } from './named-category';

const REQUESTS: Readonly<Record<string, Request>> = {
  'pharmacie ouverte': { category: 'pharmacies', when: { kind: 'now' } },
  'café avec terrasse': { category: 'cafes', criteria: ['terrace'] },
  italien: { category: 'restaurants', dish: 'italian' },
  'métro ouvert avec terrasse': { category: 'metro', when: { kind: 'now' }, criteria: ['terrace'] }
};

const findRequest: FindCategory = (query) => REQUESTS[query];

const ZONE: Zone = {
  name: 'Bastille',
  center: { longitude: 2.369, latitude: 48.853 },
  bounds: { west: 2.36, south: 48.84, east: 2.38, north: 48.86 }
};

const askedIn = (query: string, withClock: boolean, findCategory = findRequest): Promise<NamedCategory | undefined> =>
  lastValueFrom(
    namedCategory({ loadCategoryFinder: () => of(findCategory) })({
      wake: of(undefined),
      query: of(query),
      choice: of([]),
      ...(withClock ? { clock: of({ weekday: 3, minutes: 900 }) } : {})
    })
  );

describe('category named with what was asked', () => {
  it('is open at the moment asked', async () => {
    expect(await askedIn('pharmacie ouverte', true)).toStrictEqual({ category: 'pharmacies', when: { kind: 'now' } });
  });

  it('keeps the criteria asked as filters', async () => {
    expect(await askedIn('café avec terrasse', true)).toStrictEqual({ category: 'cafes', active: ['terrace'] });
  });

  it('keeps the dish asked', async () => {
    expect(await askedIn('italien', true)).toStrictEqual({ category: 'restaurants', dish: 'italian' });
  });

  it('drops the moment and the criteria of the Métro', async () => {
    expect(await askedIn('métro ouvert avec terrasse', true)).toStrictEqual({ category: 'metro' });
  });

  it('reads a day from the clock of Paris', async () => {
    expect(await askedIn('boulangerie dimanche', true, categoryNamedIn)).toStrictEqual({
      category: 'bakeries',
      when: { kind: 'day', daysAhead: 4 }
    });
  });

  it('reads the week from a Sunday when no clock is told, so Sunday is today', async () => {
    expect(await askedIn('boulangerie dimanche', false, categoryNamedIn)).toStrictEqual({
      category: 'bakeries',
      when: { kind: 'day', daysAhead: 0 }
    });
  });

  it('keeps what was asked in a zone', async () => {
    expect(
      await lastValueFrom(
        namedCategory({ loadCategoryFinder: () => of(findRequest) })({
          wake: of(undefined),
          query: of('pharmacie ouverte bastille'),
          choice: of([]),
          where: of({ what: 'pharmacie ouverte', zone: ZONE })
        })
      )
    ).toStrictEqual({ category: 'pharmacies', when: { kind: 'now' }, zone: ZONE });
  });
});
