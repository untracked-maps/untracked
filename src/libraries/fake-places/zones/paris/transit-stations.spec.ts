import { describe, expect, it } from 'vitest';
import type { FakePlace } from '../../fake-place';
import { landmarks } from './landmarks';
import { transitStations } from './transit-stations';

const ABBESSES: FakePlace = {
  id: 'station-abbesses',
  name: 'Abbesses',
  kind: 'station',
  station: 'subway',
  address: { postalCode: '75018', addressLocality: 'Paris', addressCountry: 'FR' },
  tags: { 'ref:FR:STIF': '71432' },
  coordinates: { longitude: 2.337_95, latitude: 48.884_59 },
  fame: 0
};

const famousReferences = (): readonly string[] => [
  '71410',
  '73626',
  '71139',
  '71370',
  '71359',
  '71264',
  '73794',
  '474151',
  '71135'
];

describe('the transit stations of the fake Paris', () => {
  it('are stations of Paris, without a street, known by their reference at Île-de-France Mobilités', () => {
    expect(transitStations()[0]).toEqual(ABBESSES);
  });

  it('are stations of the metro when no other line stops there', () => {
    const subwayOf = (id: string): string | undefined => transitStations().find((place) => place.id === id)?.station;
    expect(['station-bastille', 'station-auber', 'station-invalides'].map(subwayOf)).toEqual(['subway', undefined, undefined]);
  });

  it('are as many as the connection zones of metro, RER and Transilien in Paris, the famous ones left out', () => {
    expect(transitStations()).toHaveLength(251);
  });

  it('share no id with a landmark', () => {
    expect(transitStations().filter(({ id }) => landmarks().some((landmark) => landmark.id === id))).toEqual([]);
  });

  it('leave out the connection zones of the famous stations', () => {
    expect(transitStations().filter(({ tags }) => famousReferences().includes(tags?.['ref:FR:STIF'] ?? ''))).toEqual([]);
  });

  it('each have their own id', () => {
    expect(new Set(transitStations().map(({ id }) => id)).size).toBe(251);
  });
});
