import OpeningHours from 'opening_hours';
import { describe, expect, it } from 'vitest';
import { landmarks } from './landmarks';

const IN_PARIS = { lat: '48.86', lon: '2.35', address: { ['country_code' as const]: 'fr', state: '' } };

const HOURS: readonly string[] = landmarks().flatMap(({ tags }) => tags?.['opening_hours'] ?? []);

const isUnreadable = (value: string): boolean => {
  try {
    return new OpeningHours(value, IN_PARIS).getState(new Date(2026, 10, 24, 12)) === undefined;
  } catch {
    return true;
  }
};

describe('the opening hours of the landmarks', () => {
  it('are written by hand for twenty-five of them', () => {
    expect(HOURS).toHaveLength(25);
  });

  it('are values that OpenStreetMap can read', () => {
    expect(HOURS.filter(isUnreadable)).toEqual([]);
  });
});
