import { describe, expect, it } from 'vitest';
import { informationDay } from './information-day.presenter';

describe('the day the information dates from', () => {
  it('is written with its month in full', () => {
    expect(informationDay('2026-11-13', 'fr')).toBe('13 novembre');
  });

  it('is the same day wherever the visitor is', () => {
    expect(informationDay('2026-11-13T23:30:00Z', 'fr')).toBe('13 novembre');
  });
});
