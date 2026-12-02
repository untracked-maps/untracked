import { of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Coordinates, Place } from '../../../domain/place';
import type { Zone } from '../../../domain/zone';
import type { ListChoice } from './list-choice';
import type { MapArea } from './places-in-area';
import { type KindSearch, searchByType } from './search-by-type';

const bakeryAt = (id: string, coordinates: Coordinates): Place => ({
  id,
  name: id,
  kind: 'bakery',
  address: { postalCode: '75011', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates,
  fame: 0
});

const EAST = bakeryAt('east', { longitude: 2.385, latitude: 48.86 });

const MIDDLE = bakeryAt('middle', { longitude: 2.3801, latitude: 48.859 });

const ZONE: Zone = {
  name: 'Paris 11e Arrondissement',
  postcode: '75011',
  center: { longitude: 2.3801, latitude: 48.859 },
  bounds: { west: 2.37, south: 48.85, east: 2.39, north: 48.87 }
};

const MAP: MapArea = {
  center: { longitude: 2.3, latitude: 48.85 },
  bounds: { west: 2.29, south: 48.84, east: 2.31, north: 48.86 }
};

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const lastOf = (choice: ListChoice, position?: Coordinates): KindSearch => {
  const seen: KindSearch[] = [];
  scheduler().run(({ cold, flush }) => {
    searchByType({ loadPlacesIn: ({ bbox }) => of(bbox === ZONE.bounds || bbox === MAP.bounds ? [EAST, MIDDLE] : []) })({
      chosen: cold('-c', { c: choice }),
      mapView: of(MAP),
      position: of(position)
    }).subscribe((search) => {
      seen.push(search);
    });
    flush();
  });
  return seen.at(-1) ?? { status: 'closed' };
};

const namesOf = (search: KindSearch): readonly string[] =>
  search.status === 'found' ? search.places.map(({ name }) => name) : [];

describe('search by type in a zone', () => {
  it('lists the places of the zone from its centre', () => {
    expect(namesOf(lastOf({ category: 'bakeries', zone: ZONE }))).toEqual(['middle', 'east']);
  });

  it('tells the zone of the list', () => {
    expect(lastOf({ category: 'bakeries', zone: ZONE })).toMatchObject({ status: 'found', zone: ZONE });
  });

  it('lists the places of a name from the point given', () => {
    expect(namesOf(lastOf({ name: 'bakery', places: [EAST, MIDDLE], from: ZONE.center }))).toEqual(['middle', 'east']);
  });

  it('tells no zone for a category chosen with none', () => {
    expect('zone' in lastOf('bakeries')).toBe(false);
  });

  it('lists the places of a name from the point given, wherever the visitor stands', () => {
    expect(namesOf(lastOf({ name: 'bakery', places: [MIDDLE, EAST], from: EAST.coordinates }, MAP.center))).toEqual([
      'east',
      'middle'
    ]);
  });
});
