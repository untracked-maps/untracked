import { describe, expect, it } from 'vitest';
import type { Found } from '../../../domain/found';
import type { Place } from '../../../domain/place';
import type { Zone } from '../../../domain/zone';
import { enteredInZone, zonedWhereOf } from './entered-in-zone';

const ZONE: Zone = {
  name: 'Bastille',
  center: { longitude: 2.369, latitude: 48.853 },
  bounds: { west: 2.36, south: 48.84, east: 2.38, north: 48.86 }
};

const bakeryAt = (id: string, longitude: number, latitude: number): Place => ({
  id,
  name: 'Boulangerie Garcia',
  kind: 'bakery',
  address: { postalCode: '75011', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude, latitude },
  fame: 0
});

const INSIDE = bakeryAt('inside', 2.37, 48.85);

const NORTH = bakeryAt('north', 2.37, 48.87);

const SOUTH = bakeryAt('south', 2.37, 48.83);

const EAST = bakeryAt('east', 2.39, 48.85);

const WEST = bakeryAt('west', 2.35, 48.85);

const findAll = (places: readonly Found[]) => (): readonly Found[] => places;

describe('enter in a zone', () => {
  it('opens the single place of the zone', () => {
    expect(enteredInZone('garcia bastille', 'garcia', ZONE)(findAll([INSIDE, NORTH, SOUTH, EAST, WEST]), () => true)).toEqual({
      kind: 'opened',
      found: INSIDE
    });
  });

  it('lists the places of the zone from its centre', () => {
    expect(enteredInZone('garcia bastille', 'garcia', ZONE)(findAll([INSIDE, { ...INSIDE, id: 'other' }]), () => true)).toEqual(
      { kind: 'listed', query: 'garcia bastille', places: [INSIDE, { ...INSIDE, id: 'other' }], from: ZONE.center }
    );
  });

  it('reads the zone of a search with no category', () => {
    expect(zonedWhereOf(undefined, { what: 'garcia', zone: ZONE })).toEqual({ what: 'garcia', zone: ZONE });
  });

  it('reads no zone for a category', () => {
    expect(zonedWhereOf('bakeries', { what: 'garcia', zone: ZONE })).toBeUndefined();
  });

  it('reads no zone for an unknown place', () => {
    expect(zonedWhereOf(undefined, { what: 'garcia', unknown: 'rennes' })).toBeUndefined();
  });

  it('reads no zone when none is named', () => {
    expect(zonedWhereOf(undefined, undefined)).toBeUndefined();
  });
});

describe('places on the edge of a zone', () => {
  it('stand in the zone', () => {
    const southWest = bakeryAt('south-west', ZONE.bounds.west, ZONE.bounds.south);
    const northEast = bakeryAt('north-east', ZONE.bounds.east, ZONE.bounds.north);
    expect(enteredInZone('garcia bastille', 'garcia', ZONE)(findAll([southWest, northEast]), () => true)).toEqual({
      kind: 'listed',
      query: 'garcia bastille',
      places: [southWest, northEast],
      from: ZONE.center
    });
  });
});
