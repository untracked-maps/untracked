import { describe, expect, it } from 'vitest';
import { openedStationOf } from './opened-station';

describe('opened station', () => {
  it('is the station whose sheet is open', () => {
    expect(openedStationOf({ id: 'nord', kind: 'station' })).toBe('nord');
  });

  it('is none for a place that is not a station', () => {
    expect(openedStationOf({ id: 'cafe', kind: 'cafe' })).toBeUndefined();
  });

  it('is none for a place of no kind', () => {
    expect(openedStationOf({ id: 'somewhere' })).toBeUndefined();
  });

  it('is none while no place is open', () => {
    expect(openedStationOf(undefined)).toBeUndefined();
  });
});
