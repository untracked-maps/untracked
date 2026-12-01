import { of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { CategoryKey } from '../../../domain/categories';
import type { Place } from '../../../domain/place';
import type { TableFilter } from './list-filters';
import { placesPinnedOf, placesShownOf } from './places-found';
import type { MapArea } from './places-in-area';
import { type KindSearch, searchByType } from './search-by-type';

const SEEN: MapArea = {
  center: { longitude: 2.35, latitude: 48.85 },
  bounds: { west: 2.3, south: 48.8, east: 2.4, north: 48.9 }
};

const placeNumbered = (rank: number, tags?: readonly (readonly [string, string])[]): Place => ({
  id: `place-${rank}`,
  name: `Place ${rank}`,
  kind: 'cafe',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.35 + rank / 10_000, latitude: 48.85 },
  fame: 0,
  ...(tags === undefined ? {} : { tags: Object.fromEntries(tags) })
});

const UNTOLD: readonly Place[] = Array.from({ length: 30 }, (_, rank) => placeNumbered(rank));

const TWICE_DRAWN: readonly Place[] = [placeNumbered(1), { ...placeNumbered(2), name: 'Place 1' }, placeNumbered(3)];

const VEGETARIAN_TERRACE = placeNumbered(40, [
  ['outdoor_seating', 'yes'],
  ['diet:vegetarian', 'yes']
]);

type Acts = {
  readonly category: CategoryKey;
  readonly toggles?: readonly TableFilter[];
  readonly apartShown?: boolean;
};

const lastSearchOf = (places: readonly Place[], { category, toggles = [], apartShown = false }: Acts): KindSearch => {
  const chosen = new Subject<CategoryKey | undefined>();
  const toggled = new Subject<TableFilter>();
  const shown = new Subject<boolean>();
  const seen: KindSearch[] = [];
  searchByType({ loadPlacesIn: () => of(places) })({ chosen, mapView: of(SEEN), toggled, apartShown: shown }).subscribe(
    (search) => {
      seen.push(search);
    }
  );
  chosen.next(category);
  toggles.map((filter) => toggled.next(filter));
  shown.next(apartShown);
  return seen.at(-1) ?? { status: 'closed' };
};

const countOf = (search: KindSearch): number => (search.status === 'found' ? placesShownOf(search).length : 0);

const pinnedOf = (search: KindSearch): number => (search.status === 'found' ? placesPinnedOf(search).length : -1);

const idsOf = (search: KindSearch): readonly string[] => (search.status === 'found' ? search.places.map(({ id }) => id) : []);

const timetabledOf = (search: KindSearch): readonly string[] | undefined =>
  search.status === 'found' ? search.timetabled : [];

const activeOf = (search: KindSearch): readonly TableFilter[] =>
  search.status === 'found' ? (search.filters?.active ?? []) : [];

describe('the limits of the list of a category', () => {
  it('show 20 places set apart at most', () => {
    expect(
      countOf(lastSearchOf([VEGETARIAN_TERRACE, ...UNTOLD], { category: 'cafes', toggles: ['terrace'], apartShown: true }))
    ).toBe(21);
  });

  it('list 8 stations of the Métro at most', () => {
    expect(countOf(lastSearchOf(UNTOLD, { category: 'metro' }))).toBe(8);
  });

  it('list a station drawn twice once, at its nearest point', () => {
    expect(idsOf(lastSearchOf(TWICE_DRAWN, { category: 'metro' }))).toEqual(['place-1', 'place-3']);
  });

  it('tell the departures of the first 5 stations of the Métro', () => {
    expect(timetabledOf(lastSearchOf(UNTOLD, { category: 'metro' }))).toEqual([
      'place-0',
      'place-1',
      'place-2',
      'place-3',
      'place-4'
    ]);
  });

  it('pin no station of the Métro on the map, since the basemap marks them', () => {
    expect(pinnedOf(lastSearchOf(UNTOLD, { category: 'metro' }))).toBe(0);
  });

  it('pin the places of another category on the map', () => {
    expect(pinnedOf(lastSearchOf(UNTOLD, { category: 'cafes' }))).toBe(25);
  });

  it('tell no departures for another category', () => {
    expect(timetabledOf(lastSearchOf(UNTOLD, { category: 'cafes' }))).toBeUndefined();
  });

  it('remove one filter and keep the other', () => {
    expect(
      activeOf(lastSearchOf([VEGETARIAN_TERRACE], { category: 'cafes', toggles: ['terrace', 'vegetarian', 'terrace'] }))
    ).toEqual(['vegetarian']);
  });
});
