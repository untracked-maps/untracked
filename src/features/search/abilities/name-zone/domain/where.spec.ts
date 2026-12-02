import { describe, expect, it } from 'vitest';
import type { Place } from '../../../domain/place';
import type { Zone } from '../../../domain/zone';
import { whereFinderOf, whereIn } from './where';

const BOUNDS = { west: 2.37, south: 48.85, east: 2.39, north: 48.87 };

const ELEVENTH: Zone = {
  name: 'Paris 11e Arrondissement',
  postcode: '75011',
  center: { longitude: 2.38, latitude: 48.86 },
  bounds: BOUNDS
};

const BASTILLE: Zone = { name: 'Bastille', center: { longitude: 2.369, latitude: 48.853 }, bounds: BOUNDS };

const ZONES: readonly Zone[] = [ELEVENTH, BASTILLE];

const NATION: Place = {
  id: 'nation',
  name: 'Nation',
  kind: 'station',
  address: { postalCode: '75012', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.396, latitude: 48.848 },
  fame: 0
};

describe('arrondissements written in a search', () => {
  it('reads an arrondissement by its number', () => {
    expect(whereIn('pizza 11e', ZONES)).toEqual({ what: 'pizza', zone: ELEVENTH });
  });

  it('reads an arrondissement by its postcode', () => {
    expect(whereIn('pizza 75011', ZONES)).toEqual({ what: 'pizza', zone: ELEVENTH });
  });

  it('reads an arrondissement by « paris » and its bare number', () => {
    expect(whereIn('pizza paris 11', ZONES)).toEqual({ what: 'pizza', zone: ELEVENTH });
  });

  it('reads no arrondissement from a bare number', () => {
    expect(whereIn('pizza 11', ZONES)).toBeUndefined();
  });

  it('reads no arrondissement beyond the twentieth', () => {
    expect(whereIn('pizza 21e', ZONES)).toBeUndefined();
  });

  it('reads no arrondissement it does not know', () => {
    expect(whereIn('pizza 12e', ZONES)).toBeUndefined();
  });

  it('reads no station from « gare » alone', () => {
    expect(whereIn('pizza gare', ZONES)).toBeUndefined();
  });
});

describe('zones written in a search', () => {
  it('reads a zone written first', () => {
    expect(whereIn('bastille près de pizza', ZONES)).toEqual({ what: 'pizza', zone: BASTILLE });
  });

  it('reads nothing when only joining words are left', () => {
    expect(whereIn('dans le 11e', ZONES)).toBeUndefined();
  });

  it('reads nothing from a single word', () => {
    expect(whereIn('bastille', ZONES)).toBeUndefined();
  });

  it('reads nothing from an address with a number', () => {
    expect(whereIn('12 bis rue de la bastille', ZONES)).toBeUndefined();
  });

  it('reads a number written before a station as what is looked for', () => {
    expect(whereIn('12 bastille', ZONES)).toEqual({ what: '12', zone: BASTILLE });
  });
});

describe('places unknown in a search', () => {
  it('reads an unknown place after a word of place', () => {
    expect(whereIn('pizza près de saint-malo', ZONES)).toEqual({ what: 'pizza', unknown: 'saint-malo' });
  });

  it('reads no unknown place when the word of place comes first', () => {
    expect(whereIn('à saint-malo', ZONES)).toBeUndefined();
  });

  it('reads no unknown place when nothing follows the word of place', () => {
    expect(whereIn('pizza près de', ZONES)).toBeUndefined();
  });

  it('reads no unknown place when only joining words come before', () => {
    expect(whereIn('le à saint-malo', ZONES)).toBeUndefined();
  });

  it('finds the stations of the places given', () => {
    expect(whereFinderOf([NATION], [])('café nation')).toMatchObject({ what: 'café', zone: { name: 'Nation' } });
  });
});
