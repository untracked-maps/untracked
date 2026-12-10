import { describe, expect, it } from 'vitest';
import type { Coordinates } from '../../domain/trip';
import { degreesNorthOf, metresBetween } from './fake-geometry';
import { endStation, type FakeStation, startStation, stationsAround } from './fake-stations';

const LOUVRE = { longitude: 2.35, latitude: 48.85 };
const NEAR = { longitude: 2.351, latitude: 48.85 };
const FAR = { longitude: 2.36, latitude: 48.85 };
const AT_800_METRES = { longitude: 2.35, latitude: 48.85 + degreesNorthOf(800) };
const AT_801_METRES = { longitude: 2.35, latitude: 48.85 + degreesNorthOf(801) };

const station = (at: Coordinates, counts: Partial<FakeStation> = {}): FakeStation => ({
  name: 'Quai',
  at,
  renting: true,
  vehicles: 4,
  electric: 1,
  docks: 6,
  ...counts
});

const lastAround = (longitude: number): FakeStation | undefined => stationsAround({ longitude, latitude: 48.86 }).at(-1);

const rounded = ({ at, ...counts }: FakeStation): FakeStation => ({
  ...counts,
  at: { longitude: Number(at.longitude.toFixed(6)), latitude: Number(at.latitude.toFixed(6)) }
});

describe('the fake stations around a point', () => {
  it('places four stations, named and counted from the point', () => {
    expect(stationsAround(LOUVRE).map(rounded)).toEqual([
      {
        name: 'Quai Bernard',
        renting: true,
        vehicles: 3,
        electric: 0,
        docks: 12,
        at: { longitude: 2.351_503, latitude: 48.850_989 }
      },
      {
        name: 'Rue des Peupliers',
        renting: true,
        vehicles: 6,
        electric: 1,
        docks: 1,
        at: { longitude: 2.346_993, latitude: 48.851_979 }
      },
      {
        name: 'Place Carnot',
        renting: true,
        vehicles: 0,
        electric: 0,
        docks: 6,
        at: { longitude: 2.345_49, latitude: 48.847_032 }
      },
      {
        name: 'Rue Mercier',
        renting: true,
        vehicles: 3,
        electric: 3,
        docks: 11,
        at: { longitude: 2.356_013, latitude: 48.846_043 }
      }
    ]);
  });

  it('names the stations around another point from the same list', () => {
    expect(stationsAround({ longitude: 2.38, latitude: 48.88 }).map(({ name }) => name)).toEqual([
      'Place Carnot',
      'Rue Mercier',
      'Square Durand',
      'Rue Martin'
    ]);
  });

  it('names the stations around a third point from the same list', () => {
    expect(stationsAround({ longitude: 2.3, latitude: 48.86 }).map(({ name }) => name)).toEqual([
      'Rue Martin',
      'Place des Lilas',
      'Rue Lemoine',
      'Quai Bernard'
    ]);
  });

  it('lets a station other than the farthest stop renting', () => {
    expect(stationsAround({ longitude: 2.3007, latitude: 48.86 }).map(({ renting }) => renting)).toEqual([
      true,
      false,
      true,
      true
    ]);
  });

  it('places the same stations for the same point', () => {
    expect(stationsAround({ ...LOUVRE })).toEqual(stationsAround(LOUVRE));
  });

  it('keeps every station within 800 metres', () => {
    expect(Math.max(...stationsAround(LOUVRE).map(({ at }) => metresBetween(LOUVRE, at)))).toBeLessThan(800);
  });

  it('gives the farthest station a bike', () => {
    expect(lastAround(2.301)?.vehicles).toBe(1);
  });

  it('gives the farthest station a free dock', () => {
    expect(lastAround(2.3001)?.docks).toBe(1);
  });

  it('lets the farthest station rent', () => {
    expect(lastAround(2.3009)?.renting).toBe(true);
  });
});

describe('the fake stations at the edge of the network', () => {
  it.each([
    [2.22, 48.86],
    [2.47, 48.86],
    [2.35, 48.81],
    [2.35, 48.91]
  ])('are placed on its edge at longitude %f and latitude %f', (longitude, latitude) => {
    expect(stationsAround({ longitude, latitude })).toHaveLength(4);
  });

  it.each([
    [2.21, 48.86],
    [2.48, 48.86],
    [2.35, 48.8],
    [2.35, 48.92]
  ])('are none beyond it at longitude %f and latitude %f', (longitude, latitude) => {
    expect(stationsAround({ longitude, latitude })).toEqual([]);
  });
});

describe('the station a Vélib’ is taken at', () => {
  it('is within 800 metres', () => {
    expect(startStation([station(AT_800_METRES)], LOUVRE)?.at).toBe(AT_800_METRES);
  });

  it('is none farther than 800 metres', () => {
    expect(startStation([station(AT_801_METRES)], LOUVRE)).toBeUndefined();
  });

  it('is the nearest one', () => {
    expect(startStation([station(FAR), station(NEAR)], LOUVRE)?.at).toBe(NEAR);
  });

  it('skips a nearer station with no bike', () => {
    expect(startStation([station(NEAR, { vehicles: 0 }), station(FAR)], LOUVRE)?.at).toBe(FAR);
  });

  it('skips a nearer station that does not rent', () => {
    expect(startStation([station(NEAR, { renting: false }), station(FAR)], LOUVRE)?.at).toBe(FAR);
  });

  it('is none when no station has a bike', () => {
    expect(startStation([station(NEAR, { vehicles: 0 })], LOUVRE)).toBeUndefined();
  });
});

describe('the station a Vélib’ is left at', () => {
  it('is none farther than 800 metres', () => {
    expect(endStation([station(AT_801_METRES)], LOUVRE)).toBeUndefined();
  });

  it('is the nearest one', () => {
    expect(endStation([station(FAR), station(NEAR)], LOUVRE)?.at).toBe(NEAR);
  });

  it('skips a nearer full station', () => {
    expect(endStation([station(NEAR, { docks: 0 }), station(FAR)], LOUVRE)?.at).toBe(FAR);
  });
});
