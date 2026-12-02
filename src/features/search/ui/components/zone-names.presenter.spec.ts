import { describe, expect, it } from 'vitest';
import type { Zone } from '../../domain/zone';
import { zoneNameOf } from './zone-names.presenter';

const ZONE: Zone = {
  name: 'Bastille',
  center: { longitude: 2.369, latitude: 48.853 },
  bounds: { west: 2.36, south: 48.84, east: 2.38, north: 48.86 }
};

describe('name of a zone', () => {
  it('is the name of a station', () => {
    expect(zoneNameOf(ZONE)).toBe('Bastille');
  });

  it('is the number of an arrondissement', () => {
    expect(zoneNameOf({ ...ZONE, name: 'Paris 11e Arrondissement', postcode: '75011' })).toBe('Arrondissement 11');
  });

  it('is the first arrondissement', () => {
    expect(zoneNameOf({ ...ZONE, name: 'Paris 1er Arrondissement', postcode: '75001' })).toBe('Arrondissement 1');
  });
});
