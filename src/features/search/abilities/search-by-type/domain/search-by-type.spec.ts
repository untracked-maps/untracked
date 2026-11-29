import { type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Coordinates, Place } from '../../../domain/place';
import type { CategoryKey } from './categories';
import type { LoadPlacesIn, MapArea } from './places-in-area';
import { type KindSearch, placesFoundAt, searchByType } from './search-by-type';

const CENTRE: Coordinates = { longitude: 2.35, latitude: 48.85 };

const NORTH: Coordinates = { longitude: 2.35, latitude: 48.9 };

const bakeryAt = (id: string, coordinates: Coordinates): Place => ({
  id,
  name: id,
  kind: 'bakery',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates,
  fame: 0
});

const NEAR = bakeryAt('near', { longitude: 2.351, latitude: 48.851 });

const FAR = bakeryAt('far', { longitude: 2.36, latitude: 48.86 });

const NORTHERN = bakeryAt('northern', NORTH);

const areaAt = (center: Coordinates): MapArea => ({
  center,
  bounds: {
    west: center.longitude - 0.01,
    south: center.latitude - 0.01,
    east: center.longitude + 0.01,
    north: center.latitude + 0.01
  }
});

const AREAS: Readonly<Record<string, MapArea>> = { c: areaAt(CENTRE), n: areaAt(NORTH) };

const CHOICES: Readonly<Record<string, CategoryKey | undefined>> = { b: 'bakeries', p: 'pharmacies', x: undefined };

const PLACES_BY_AREA: Readonly<Record<string, readonly Place[]>> = { '2.35,48.85': [FAR, NEAR], '2.35,48.9': [NORTHERN] };

const placesAround: LoadPlacesIn = ({ bbox }) =>
  of(PLACES_BY_AREA[`${(bbox.west + bbox.east) / 2},${(bbox.south + bbox.north) / 2}`] ?? []);

const CLOSED: KindSearch = { status: 'closed' };

const SEARCHING: KindSearch = { status: 'searching', category: 'bakeries' };

const FOUND: KindSearch = { status: 'found', category: 'bakeries', places: [NEAR, FAR], framed: true };

const AGAIN: KindSearch = { status: 'found', category: 'bakeries', places: [NORTHERN], framed: false };

const placesListed = (search: KindSearch): readonly Place[] => (search.status === 'found' ? search.places : []);

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

type Helpers = Pick<Parameters<Parameters<TestScheduler['run']>[0]>[0], 'hot' | 'cold'>;

type Marbles = {
  readonly chosen: string;
  readonly stops?: string;
  readonly position?: string;
  readonly loadPlacesIn?: LoadPlacesIn;
};

const searchesOf =
  ({ hot }: Helpers) =>
  ({ chosen, stops = '', position = '', loadPlacesIn = placesAround }: Marbles): Observable<KindSearch> =>
    searchByType({ loadPlacesIn })({
      chosen: hot(chosen, CHOICES),
      mapView: hot('c', AREAS),
      stops: hot(stops, AREAS),
      position: hot(position, { n: NORTH })
    });

describe('search by type', () => {
  it('is closed before a category is chosen', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(searchesOf(helpers)({ chosen: '---' })).toBe('c', { c: CLOSED });
    });
  });

  it('lists the places of the visible area, the nearest to its centre first', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(searchesOf(helpers)({ chosen: '-b' })).toBe('c(sf)', { c: CLOSED, s: SEARCHING, f: FOUND });
    });
  });

  it('tells the visitor no place of the category stands in the visible area', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(searchesOf(helpers)({ chosen: '-b', loadPlacesIn: () => of([]) }))
        .toBe('c(sn)', { c: CLOSED, s: SEARCHING, n: { status: 'none-near', category: 'bakeries' } });
    });
  });

  it('tells the visitor the list is unavailable when the places cannot be loaded', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(searchesOf(helpers)({ chosen: '-b', loadPlacesIn: () => helpers.cold('#') }))
        .toBe('c(su)', { c: CLOSED, s: SEARCHING, u: { status: 'unavailable', category: 'bakeries' } });
    });
  });

  it('closes when the visitor closes the list', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(searchesOf(helpers)({ chosen: '-b----x' }))
        .toBe('c(sf)-c', { c: CLOSED, s: SEARCHING, f: FOUND });
    });
  });

  it('keeps the position of the visitor beside the places', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(searchesOf(helpers)({ position: 'n', chosen: '-b' }))
        .toBe('c(sf)', { c: CLOSED, s: SEARCHING, f: { ...FOUND, position: NORTH } });
    });
  });
});

describe('search by type as the visitor moves the map', () => {
  it('lists the places again, without searching nor framing, once the visitor stops moving the map', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(searchesOf(helpers)({ chosen: '-b', stops: '------n' }))
        .toBe('c(sf)-a', { c: CLOSED, s: SEARCHING, f: FOUND, a: AGAIN });
    });
  });

  it('lists nothing when the visitor stops moving the map before a category is chosen', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(searchesOf(helpers)({ chosen: '---', stops: '-n' })).toBe('c', { c: CLOSED });
    });
  });

  it('lists nothing again once the list is closed', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(searchesOf(helpers)({ chosen: '-b----x', stops: '--------n' }))
        .toBe('c(sf)-c', { c: CLOSED, s: SEARCHING, f: FOUND });
    });
  });
});

describe('the places asked by the search by type', () => {
  it('are 25 of the category chosen in the visible area', () => {
    const asked: Parameters<LoadPlacesIn>[0][] = [];
    scheduler().run((helpers) => {
      helpers.expectObservable(
        searchesOf(helpers)({
          chosen: '-p',
          loadPlacesIn: (query) => {
            asked.push(query);
            return of([]);
          }
        })
      );
    });
    expect(asked).toEqual([{ bbox: areaAt(CENTRE).bounds, category: 'pharmacies', limit: 25 }]);
  });

  it('are 25 at most', () => {
    const many = Array.from({ length: 30 }, (_, index) => bakeryAt(`bakery-${index}`, CENTRE));
    const listed: KindSearch[] = [];
    scheduler().run((helpers) => {
      searchesOf(helpers)({ chosen: '-b', loadPlacesIn: () => of(many) }).subscribe((search) => {
        listed.push(search);
      });
    });
    expect(listed.flatMap(placesListed).length).toBe(25);
  });
});

describe('where the places found stand', () => {
  it('is told for the places found at the choice of a category', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(placesFoundAt(cold('csf', { c: CLOSED, s: SEARCHING, f: FOUND }))).toBe('--p', {
        p: [NEAR.coordinates, FAR.coordinates]
      });
    });
  });

  it('is not told for the places listed again after a move', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(placesFoundAt(cold('a', { a: AGAIN }))).toBe('-');
    });
  });
});
