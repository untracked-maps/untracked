import { of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../../domain/place';
import type { AskedCategory } from './list-choice';
import type { LoadPlacesIn, MapArea } from './places-in-area';
import { type KindSearch, searchByType } from './search-by-type';

const restaurant = (id: string, cuisine: string, longitude: number): Place => ({
  id,
  name: id,
  kind: 'restaurant',
  cuisine,
  address: { postalCode: '75011', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude, latitude: 48.85 },
  fame: 0
});

const PLACES: readonly Place[] = [restaurant('roma', 'italian', 2.3), restaurant('lou', 'french', 2.301)];

const MAP: MapArea = {
  center: { longitude: 2.3, latitude: 48.85 },
  bounds: { west: 2.29, south: 48.84, east: 2.31, north: 48.86 }
};

const SERVING: Readonly<Record<string, readonly Place[]>> = { italian: PLACES.slice(0, 1), greek: [] };

const loadPlacesIn: LoadPlacesIn = ({ dish }) => of(SERVING[String(dish)] ?? PLACES);

const lastOf = (choice: AskedCategory, load: LoadPlacesIn = loadPlacesIn): KindSearch => {
  const seen: KindSearch[] = [];
  new TestScheduler((actual, expected) => expect(actual).toEqual(expected)).run(({ cold, flush }) => {
    searchByType({ loadPlacesIn: load })({ chosen: cold('-c', { c: choice }), mapView: of(MAP) }).subscribe((search) => {
      seen.push(search);
    });
    flush();
  });
  return seen.at(-1) ?? { status: 'closed' };
};

describe('search by type with a dish', () => {
  it('lists the places that serve it', () => {
    expect(lastOf({ category: 'restaurants', dish: 'italian' })).toMatchObject({ places: [PLACES[0]] });
  });

  it('tells the dish of the list', () => {
    expect(lastOf({ category: 'restaurants', dish: 'italian' })).toMatchObject({ dish: 'italian' });
  });

  it('tells the dish no place near serves', () => {
    expect(lastOf({ category: 'restaurants', dish: 'greek' })).toEqual({
      status: 'none-near',
      category: 'restaurants',
      dish: 'greek'
    });
  });

  it('tells no dish when none is asked and no place is near', () => {
    expect('dish' in lastOf({ category: 'restaurants' }, () => of([]))).toBe(false);
  });

  it('tells no dish when none is asked', () => {
    expect('dish' in lastOf({ category: 'restaurants' })).toBe(false);
  });

  it('lists every place when no dish is asked', () => {
    expect(lastOf({ category: 'restaurants' })).toMatchObject({ places: PLACES });
  });
});

describe('search by type with filters asked', () => {
  it('chooses the filters asked', () => {
    expect(lastOf({ category: 'restaurants', active: ['terrace'] })).toMatchObject({ filters: { active: ['terrace'] } });
  });

  it('chooses the moment asked', () => {
    expect(lastOf({ category: 'restaurants', when: { kind: 'now' } })).toMatchObject({ filters: { when: { kind: 'now' } } });
  });
});
