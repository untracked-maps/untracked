import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Coordinates, Place } from '../../../domain/place';
import { placesFoundAt } from './places-found';
import type { MapArea } from './places-in-area';
import { type KindSearch, searchByType } from './search-by-type';

const PARIS: MapArea = {
  bounds: { north: 48.9, east: 2.4, south: 48.8, west: 2.3 },
  center: { latitude: 48.85, longitude: 2.35 }
};

const pharmacyAt = (longitude: number): Place => ({
  id: `pharmacy-${longitude}`,
  name: 'Pharmacie du Marché',
  kind: 'pharmacy',
  coordinates: { latitude: 48.85, longitude },
  address: { addressCountry: 'FR', addressLocality: 'Paris', postalCode: '75001' },
  fame: 0
});

const MANY: readonly Place[] = Array.from({ length: 55 }, (_, rank) => pharmacyAt(2.3554 - rank / 10_000));

const NEAR: Coordinates = { longitude: 2.351, latitude: 48.851 };

const POINT: MapArea = {
  bounds: { north: 48.85, east: 2.35, south: 48.85, west: 2.35 },
  center: { latitude: 48.85, longitude: 2.35 }
};

const lastSearchOf = (places: readonly Place[], position?: Coordinates, area: MapArea = PARIS): KindSearch => {
  const searches: KindSearch[] = [];
  searchByType({ loadPlacesIn: () => of([]) })({
    chosen: of({ name: 'pharmacie', places }),
    mapView: of(area),
    position: of(position)
  }).subscribe((search) => {
    searches.push(search);
  });
  return searches.at(-1) ?? { status: 'closed' };
};

const framedOf = (search: KindSearch): readonly Coordinates[] => {
  const framed: (readonly Coordinates[])[] = [];
  placesFoundAt(of(search)).subscribe((coordinates) => {
    framed.push(coordinates);
  });
  return framed.flat();
};

describe('list of a name', () => {
  it('keeps the 40 nearest places', () => {
    expect(lastSearchOf(MANY)).toMatchObject({ status: 'found', places: MANY.toReversed().slice(0, 40) });
  });

  it('is titled by the text entered', () => {
    expect(lastSearchOf(MANY)).toMatchObject({ category: 'named', name: 'pharmacie', fromYou: false });
  });

  it('stays closed without a place', () => {
    expect(lastSearchOf([])).toEqual({ status: 'closed' });
  });

  it('frames the first 6 places', () => {
    expect(framedOf(lastSearchOf(MANY))).toEqual(
      MANY.toReversed()
        .slice(0, 6)
        .map(({ coordinates }) => coordinates)
    );
  });

  it('frames the visitor too when the places come from them', () => {
    expect(framedOf(lastSearchOf(MANY, NEAR)).at(-1)).toEqual(NEAR);
  });

  it('frames without the visitor when the places come from the centre', () => {
    expect(framedOf(lastSearchOf(MANY, { longitude: 2.45, latitude: 48.95 }))).toHaveLength(6);
  });

  it('comes from the visitor standing right at the centre of the map', () => {
    expect(lastSearchOf(MANY, POINT.center, POINT)).toMatchObject({ fromYou: true });
  });

  it('comes from the visitor near the centre of the map', () => {
    expect(lastSearchOf(MANY, NEAR)).toMatchObject({ fromYou: true });
  });

  it('comes from the centre of the map when the visitor stands far', () => {
    expect(lastSearchOf(MANY, { longitude: 2.45, latitude: 48.95 })).toMatchObject({ fromYou: false });
  });
});
