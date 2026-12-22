import { describe, expect, it } from 'vitest';
import type { FakeBikeStation } from '#libraries/fake-bike-stations/fake-bike-stations';
import type { Coordinates } from '../../domain/trip';
import { degreesNorthOf } from './fake-geometry';
import { endStation, startStation } from './fake-stations';

const LOUVRE = { longitude: 2.35, latitude: 48.85 };
const NEAR = { longitude: 2.351, latitude: 48.85 };
const FAR = { longitude: 2.36, latitude: 48.85 };
const AT_800_METRES = { longitude: 2.35, latitude: 48.85 + degreesNorthOf(800) };
const AT_801_METRES = { longitude: 2.35, latitude: 48.85 + degreesNorthOf(801) };

const station = (at: Coordinates, counts: Partial<FakeBikeStation> = {}): FakeBikeStation => ({
  id: 'quai',
  name: 'Quai',
  at,
  renting: true,
  vehicles: 4,
  electric: 1,
  docks: 6,
  ...counts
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

  it('skips a nearer station whose free docks are unknown', () => {
    const { docks: _, ...untold } = station(NEAR);
    expect(endStation([untold, station(FAR)], LOUVRE)?.at).toBe(FAR);
  });

  it('skips a nearer station that does not rent', () => {
    expect(endStation([station(NEAR, { renting: false }), station(FAR)], LOUVRE)?.at).toBe(FAR);
  });
});
