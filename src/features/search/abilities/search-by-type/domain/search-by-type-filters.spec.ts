import { type Observable, of, throwError } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { CategoryKey } from '../../../domain/categories';
import type { Place } from '../../../domain/place';
import type { Filters } from './filtered-places';
import type { Opening, TableFilter } from './list-filters';
import type { MomentChoice, WallClock } from './moments';
import type { LoadPlacesIn, MapArea } from './places-in-area';
import { type KindSearch, type OpeningsAt, searchByType } from './search-by-type';

type Helpers = Pick<Parameters<Parameters<TestScheduler['run']>[0]>[0], 'hot'>;

const AREA: MapArea = {
  center: { longitude: 2.35, latitude: 48.85 },
  bounds: { west: 2.34, south: 48.84, east: 2.36, north: 48.86 }
};

const cafeAt = (id: string, step: number, terrace?: string): Place => ({
  id,
  name: id,
  kind: 'cafe',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.35 + step * 0.001, latitude: 48.85 },
  fame: 0,
  ...(terrace === undefined ? {} : { tags: Object.fromEntries([['outdoor_seating', terrace]]) })
});

const TERRACE = cafeAt('terrace', 1, 'yes');

const INDOORS = cafeAt('indoors', 2, 'no');

const UNTOLD = cafeAt('untold', 3);

const CAFES: readonly Place[] = [UNTOLD, INDOORS, TERRACE];

const OPENINGS: ReadonlyMap<string, Opening> = new Map([
  ['terrace', 'closed'],
  ['indoors', 'open']
]);

const MORNING: WallClock = { weekday: 1, minutes: 600 };

const CHOICES: Readonly<Record<string, CategoryKey | undefined>> = { c: 'cafes', b: 'bars', m: 'metro', x: undefined };

const MOMENTS: Readonly<Record<string, MomentChoice | undefined>> = { n: 'now', t: 'tonight', x: undefined };

const FILTERS: Readonly<Record<string, TableFilter>> = { t: 'terrace' };

const SHOWN: Readonly<Record<string, boolean>> = { y: true };

type Marbles = {
  readonly chosen: string;
  readonly moments?: string;
  readonly toggled?: string;
  readonly apartShown?: string;
  readonly stops?: string;
  readonly openingsAt?: OpeningsAt;
  readonly loadPlacesIn?: LoadPlacesIn;
};

const lastOf =
  ({ hot }: Helpers) =>
  ({
    chosen,
    moments = '',
    toggled = '',
    apartShown = '',
    stops = '',
    openingsAt = (): Observable<ReadonlyMap<string, Opening>> => of(OPENINGS),
    loadPlacesIn = (): Observable<readonly Place[]> => of(CAFES)
  }: Marbles): Observable<KindSearch> =>
    searchByType({ loadPlacesIn, openingsAt })({
      chosen: hot(chosen, CHOICES),
      mapView: hot('a', { a: AREA }),
      stops: hot(stops, { a: AREA }),
      moments: hot(moments, MOMENTS),
      toggled: hot(toggled, FILTERS),
      apartShown: hot(apartShown, SHOWN),
      clock: hot('k', { k: MORNING })
    });

const finalSearch = (marbles: Marbles): KindSearch => {
  const seen: KindSearch[] = [];
  new TestScheduler((actual, expected) => expect(actual).toEqual(expected)).run((helpers) => {
    lastOf(helpers)(marbles).subscribe((search) => {
      seen.push(search);
    });
  });
  return seen.at(-1) ?? { status: 'closed' };
};

const namesListed = (search: KindSearch): readonly string[] =>
  search.status === 'found' ? search.places.map(({ id }) => id) : [];

const filtersOf = (search: KindSearch): Filters | undefined => (search.status === 'found' ? search.filters : undefined);

describe('a table filter of the list', () => {
  it('keeps the places that answer yes', () => {
    expect(namesListed(finalSearch({ chosen: '-c', toggled: '--t' }))).toEqual(['terrace']);
  });

  it('counts the places that match', () => {
    expect(finalSearch({ chosen: '-c', toggled: '--t' })).toMatchObject({ filters: { matching: 1, active: ['terrace'] } });
  });

  it('counts the places set apart', () => {
    expect(finalSearch({ chosen: '-c', toggled: '--t' })).toMatchObject({ filters: { apartCount: 1, apart: [] } });
  });

  it('lists the places set apart once the visitor shows them', () => {
    expect(finalSearch({ chosen: '-c', toggled: '--t', apartShown: '---y' })).toMatchObject({
      filters: { apart: [UNTOLD] }
    });
  });

  it('is offered while no place is filtered', () => {
    expect(finalSearch({ chosen: '-c' })).toMatchObject({ filters: { offered: ['terrace'] } });
  });

  it('is removed when touched again', () => {
    expect(namesListed(finalSearch({ chosen: '-c', toggled: '--t-t' }))).toEqual(['terrace', 'indoors', 'untold']);
  });

  it('does not frame the map again', () => {
    expect(finalSearch({ chosen: '-c', toggled: '--t' })).toMatchObject({ framed: false });
  });

  it('is reset when the visitor changes category', () => {
    expect(finalSearch({ chosen: '-c--b', toggled: '--t' })).toMatchObject({ filters: { active: [] } });
  });

  it('is kept when the list follows the map', () => {
    expect(finalSearch({ chosen: '-c', toggled: '--t', stops: '----a' })).toMatchObject({ filters: { active: ['terrace'] } });
  });
});

describe('the moment chosen for the list', () => {
  it('keeps the places open then', () => {
    expect(namesListed(finalSearch({ chosen: '-c', moments: '--n' }))).toEqual(['indoors']);
  });

  it('sets apart the places whose hours are unknown', () => {
    expect(finalSearch({ chosen: '-c', moments: '--n' })).toMatchObject({ filters: { apartCount: 1 } });
  });

  it('is the moment the visitor chose', () => {
    expect(finalSearch({ chosen: '-c', moments: '--t' })).toMatchObject({
      filters: { when: { kind: 'at', daysAhead: 0, minutes: 1200 } }
    });
  });

  it('is kept when chosen before the list opens', () => {
    expect(finalSearch({ chosen: '---c', moments: '--n' })).toMatchObject({ filters: { when: { kind: 'now' } } });
  });

  it('is kept when the visitor changes category', () => {
    expect(finalSearch({ chosen: '-c--b', moments: '--n' })).toMatchObject({ filters: { when: { kind: 'now' } } });
  });

  it('is removed when the visitor closes the list', () => {
    expect(filtersOf(finalSearch({ chosen: '-c--x-c', moments: '--n' }))?.when).toBeUndefined();
  });

  it('is removed when the visitor removes it', () => {
    expect(namesListed(finalSearch({ chosen: '-c', moments: '--n-x' }))).toEqual(['terrace', 'indoors', 'untold']);
  });

  it('sets every place apart when their hours cannot be read', () => {
    expect(
      finalSearch({ chosen: '-c', moments: '--n', openingsAt: () => throwError(() => new Error('offline')) })
    ).toMatchObject({ places: [], filters: { apartCount: 3 } });
  });

  it('is asked of the places loaded', () => {
    const asked: (readonly string[])[] = [];
    finalSearch({
      chosen: '-c',
      moments: '--n',
      openingsAt: (places) => {
        asked.push(places.map(({ id }) => id));
        return of(OPENINGS);
      }
    });
    expect(asked).toEqual([['terrace', 'indoors', 'untold']]);
  });
});

describe('the list of the Métro', () => {
  it('has no filter', () => {
    expect(filtersOf(finalSearch({ chosen: '-m', moments: '--n' }))).toBeUndefined();
  });

  it('keeps every station', () => {
    expect(namesListed(finalSearch({ chosen: '-m', moments: '--n' }))).toEqual(['terrace', 'indoors', 'untold']);
  });
});
