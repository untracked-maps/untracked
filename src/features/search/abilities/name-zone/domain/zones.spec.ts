import { describe, expect, it } from 'vitest';
import type { Place } from '../../../domain/place';
import { zonesOf } from './zones';

const STATION: Place = {
  id: 'bastille',
  name: 'Bastille',
  kind: 'station',
  address: { postalCode: '75011', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.369, latitude: 48.853 },
  fame: 0
};

const WIDE = [
  { longitude: 2.3, latitude: 48.8 },
  { longitude: 2.4, latitude: 48.9 }
];

const SMALL = [
  { longitude: 2.38, latitude: 48.86 },
  { longitude: 2.381, latitude: 48.861 }
];

describe('zones of a search', () => {
  it('frame an arrondissement on its outline, widened by 5 %', () => {
    expect(zonesOf([], [{ name: 'Wide', postalCode: '75011', outline: WIDE }])[0]?.bounds.east).toBeCloseTo(2.4025, 4);
  });

  it('frame an arrondissement up to its north, widened by 5 %', () => {
    expect(zonesOf([], [{ name: 'Wide', postalCode: '75011', outline: WIDE }])[0]?.bounds.north).toBeCloseTo(48.9025, 4);
  });

  it('frame an arrondissement down to its south, widened by 5 %', () => {
    expect(zonesOf([], [{ name: 'Wide', postalCode: '75011', outline: WIDE }])[0]?.bounds.south).toBeCloseTo(48.7975, 4);
  });

  it('centre an arrondissement on its outline', () => {
    expect(zonesOf([], [{ name: 'Wide', postalCode: '75011', outline: WIDE }])[0]?.center.longitude).toBeCloseTo(2.35);
  });

  it('keep an arrondissement 1.5 km high at least', () => {
    expect(zonesOf([], [{ name: 'Small', postalCode: '75011', outline: SMALL }])[0]?.bounds.north).toBeCloseTo(48.8672);
  });

  it('keep an arrondissement 1.5 km wide at least', () => {
    expect(zonesOf([], [{ name: 'Small', postalCode: '75011', outline: SMALL }])[0]?.bounds.east).toBeCloseTo(2.3907);
  });

  it('leave out an arrondissement with no outline', () => {
    expect(zonesOf([], [{ name: 'None', postalCode: '75011', outline: [] }])).toEqual([]);
  });

  it('frame a station 2 km around it', () => {
    expect(zonesOf([STATION], [])[0]?.bounds.west).toBeCloseTo(2.3555);
  });

  it('leave out the places that are not stations', () => {
    expect(zonesOf([{ ...STATION, kind: 'cafe' }], [])).toEqual([]);
  });
});
