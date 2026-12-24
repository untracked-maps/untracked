import { describe, expect, it } from 'vitest';
import type { Zone } from '../../../domain/zone';
import { whereIn } from './where';

const arrondissement = (name: string, postcode: string): Zone => ({
  name,
  postcode,
  center: { longitude: 2.38, latitude: 48.86 },
  bounds: { west: 2.37, south: 48.85, east: 2.39, north: 48.87 }
});

const ZONES: readonly Zone[] = [
  arrondissement('Paris 1er Arrondissement', '75001'),
  arrondissement('Paris 2e Arrondissement', '75002'),
  arrondissement('Paris 3e Arrondissement', '75003'),
  arrondissement('Paris 11e Arrondissement', '75011')
];

describe('arrondissements written in English in a search', () => {
  it.each([
    ['pizza 1st', '75001'],
    ['pizza 2nd', '75002'],
    ['pizza 3rd', '75003'],
    ['pizza 11th', '75011'],
    ['pizza 11th arrondissement', '75011'],
    ['pizza in the 11th district', '75011'],
    ['pizza close to the 11e', '75011']
  ])('are read in "%s"', (query, postcode) => {
    expect(whereIn(query, ZONES)).toMatchObject({ zone: { postcode } });
  });

  it('leave what is looked for alone', () => {
    expect(whereIn('pizza in the 11th', ZONES)).toMatchObject({ what: 'pizza' });
  });
});

describe('places unknown written in English in a search', () => {
  it.each(['in', 'at', 'near', 'close to', 'next to', 'around', 'by'])('are read after « %s »', (joining) => {
    expect(whereIn(`pizza ${joining} saint-malo`, ZONES)).toEqual({ what: 'pizza', unknown: 'saint-malo' });
  });
});
