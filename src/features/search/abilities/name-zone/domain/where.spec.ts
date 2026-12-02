import { describe, expect, it } from 'vitest';
import type { Place } from '../../../domain/place';
import type { Zone } from '../../../domain/zone';
import { whereFinderOf, whereIn } from './where';

const BOUNDS = { west: 2.37, south: 48.85, east: 2.39, north: 48.87 };

const zoneOf = (name: string, postcode?: string): Zone => ({
  name,
  ...(postcode === undefined ? {} : { postcode }),
  center: { longitude: 2.38, latitude: 48.86 },
  bounds: BOUNDS
});

const NOUGHTH = zoneOf('Paris 0e Arrondissement', '75000');

const FIRST = zoneOf('Paris 1er Arrondissement', '75001');

const ELEVENTH = zoneOf('Paris 11e Arrondissement', '75011');

const TWENTIETH = zoneOf('Paris 20e Arrondissement', '75020');

const TWENTY_FIRST = zoneOf('Paris 21e Arrondissement', '75021');

const MARAIS = zoneOf('Marais', '75004');

const BASTILLE = zoneOf('Bastille');

const GARE_DE_LYON = zoneOf('Gare de Lyon');

const GARE = zoneOf('Gare');

const ZONES: readonly Zone[] = [NOUGHTH, FIRST, ELEVENTH, TWENTIETH, TWENTY_FIRST, MARAIS, BASTILLE, GARE_DE_LYON, GARE];

const NATION: Place = {
  id: 'nation',
  name: 'Nation',
  kind: 'station',
  address: { postalCode: '75012', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.396, latitude: 48.848 },
  fame: 0
};

describe('arrondissements written in a search', () => {
  it('are read by their number', () => {
    expect(whereIn('pizza 11e', ZONES)).toEqual({ what: 'pizza', zone: ELEVENTH });
  });

  it('are read by their postcode', () => {
    expect(whereIn('pizza 75011', ZONES)).toEqual({ what: 'pizza', zone: ELEVENTH });
  });

  it('are read by « paris » and their bare number', () => {
    expect(whereIn('pizza paris 11', ZONES)).toEqual({ what: 'pizza', zone: ELEVENTH });
  });

  it('start at the first', () => {
    expect(whereIn('pizza 1er', ZONES)).toEqual({ what: 'pizza', zone: FIRST });
  });

  it('end at the twentieth', () => {
    expect(whereIn('pizza 20e', ZONES)).toEqual({ what: 'pizza', zone: TWENTIETH });
  });

  it('are not read from a bare number', () => {
    expect(whereIn('pizza 11', ZONES)).toBeUndefined();
  });

  it('are not read from number nought', () => {
    expect(whereIn('pizza 0e', ZONES)).toBeUndefined();
  });

  it('are not read beyond the twentieth', () => {
    expect(whereIn('pizza 21e', ZONES)).toBeUndefined();
  });

  it('are not read from two numbers', () => {
    expect(whereIn('pizza 11e 12e', ZONES)).toBeUndefined();
  });

  it('are not read from a name', () => {
    expect(whereIn('pizza marais', ZONES)).toBeUndefined();
  });
});

describe('numbers that name no arrondissement', () => {
  it('hold no number before the ordinal', () => {
    expect(whereIn('pizza 211e', ZONES)).toBeUndefined();
  });

  it('hold nothing after the ordinal', () => {
    expect(whereIn('pizza 11ex', ZONES)).toBeUndefined();
  });

  it('hold no digit before the postcode', () => {
    expect(whereIn('pizza 175011', ZONES)).toBeUndefined();
  });

  it('hold no digit after the postcode', () => {
    expect(whereIn('pizza 750111', ZONES)).toBeUndefined();
  });

  it('hold no third digit after « paris »', () => {
    expect(whereIn('pizza paris 111', ZONES)).toBeUndefined();
  });
});

describe('stations written in a search', () => {
  it('are read in full', () => {
    expect(whereIn('pizza gare de lyon', ZONES)).toEqual({ what: 'pizza', zone: GARE_DE_LYON });
  });

  it('are read with « station » before their name', () => {
    expect(whereIn('pizza station bastille', ZONES)).toEqual({ what: 'pizza', zone: BASTILLE });
  });

  it('are not read from words run together', () => {
    expect(whereIn('pizza delyon', ZONES)).toBeUndefined();
  });

  it('are not read from « gare » alone', () => {
    expect(whereIn('pizza gare', ZONES)).toBeUndefined();
  });

  it('are found among the places given', () => {
    expect(whereFinderOf([NATION], [])('café nation')).toMatchObject({ what: 'café', zone: { name: 'Nation' } });
  });
});

describe('zones written in a search', () => {
  it('are read when written first', () => {
    expect(whereIn('bastille près de pizza', ZONES)).toEqual({ what: 'pizza', zone: BASTILLE });
  });

  it('keep every word of what is looked for', () => {
    expect(whereIn("pizza l'ami bastille", ZONES)).toEqual({ what: "pizza l'ami", zone: BASTILLE });
  });

  it('are not read when only joining words are left', () => {
    expect(whereIn('dans le 11e', ZONES)).toBeUndefined();
  });

  it('are not read from the zone alone', () => {
    expect(whereIn('bastille', ZONES)).toBeUndefined();
  });

  it('are not read from an empty search', () => {
    expect(whereIn('', ZONES)).toBeUndefined();
  });

  it('read a number before a station as what is looked for', () => {
    expect(whereIn('12 bastille', ZONES)).toEqual({ what: '12', zone: BASTILLE });
  });
});

describe('streets written in a search', () => {
  it('name no zone', () => {
    expect(whereIn('12 Bis rue de la bastille', ZONES)).toBeUndefined();
  });

  it('start after a number only', () => {
    expect(whereIn('b12 rue bastille', ZONES)).toEqual({ what: 'b12 rue', zone: BASTILLE });
  });

  it('start after a number with nothing behind', () => {
    expect(whereIn('12b rue bastille', ZONES)).toEqual({ what: '12b rue', zone: BASTILLE });
  });
});

describe('places unknown in a search', () => {
  it('are read after a word of place', () => {
    expect(whereIn('pizza près de saint-malo', ZONES)).toEqual({ what: 'pizza', unknown: 'saint-malo' });
  });

  it('keep every word', () => {
    expect(whereIn('pizza à saint malo', ZONES)).toEqual({ what: 'pizza', unknown: 'saint malo' });
  });

  it('are not read with no word of place', () => {
    expect(whereIn('boulangerie saint-malo', ZONES)).toBeUndefined();
  });

  it('are not read when the word of place comes first', () => {
    expect(whereIn('à saint-malo', ZONES)).toBeUndefined();
  });

  it('are not read when nothing follows the word of place', () => {
    expect(whereIn('pizza près de', ZONES)).toBeUndefined();
  });

  it('are not read when only joining words come before', () => {
    expect(whereIn('le à saint-malo', ZONES)).toBeUndefined();
  });
});
