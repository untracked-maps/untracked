import { describe, expect, it } from 'vitest';
import type { FakeStation } from '../../fake-station';
import { landmarks } from './landmarks';
import { stations } from './stations';
import { transitStations } from './transit-stations';

const stationOf = (id: string): FakeStation | undefined => stations().find((station) => station.id === id);

describe('the famous stations of the fake Paris', () => {
  it('start with the seven famous stations among the landmarks', () => {
    expect(stations().map(({ id }) => id)).toEqual([
      ...landmarks()
        .filter(({ kind }) => kind === 'station')
        .map(({ id }) => id),
      ...transitStations().map(({ id }) => id)
    ]);
  });

  it('give a station its reference at Île-de-France Mobilités', () => {
    expect(stationOf('gare-du-nord')?.tags).toEqual({ 'ref:FR:STIF': '71410' });
  });

  it('give a transit station its reference at Île-de-France Mobilités', () => {
    expect(stationOf('station-abbesses')?.tags).toEqual({ 'ref:FR:STIF': '71432' });
  });

  it('give a transit station its lines', () => {
    expect(stationOf('station-havre-caumartin')?.lines.map(({ tags }) => tags['ref'])).toEqual(['3', '9']);
  });

  it('give no exit to a transit station', () => {
    expect(stationOf('station-abbesses')?.exits).toEqual([]);
  });

  it('give each line of a station from the list of lines', () => {
    expect(stationOf('gare-du-nord')?.lines.map(({ tags }) => tags['ref'])).toEqual(['4', '5', 'B', 'D', 'H', 'K']);
  });

  it('leave out the direction of a line that ends at the station', () => {
    expect(stationOf('gare-d-austerlitz')?.lines.find(({ id }) => id === 'metro-10')?.directions).toEqual([
      'Boulogne–Point de Saint-Cloud'
    ]);
  });

  it('give its exits to a station', () => {
    expect(stationOf('gare-de-lyon')?.exits).toHaveLength(5);
  });
});
