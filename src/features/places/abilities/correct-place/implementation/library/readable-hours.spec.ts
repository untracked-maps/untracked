import { describe, expect, it } from 'vitest';
import { readableHours } from './readable-hours';

describe('opening hours parsed by the opening_hours library', () => {
  it('are given when it reads them', () => {
    expect(readableHours('Mo 09:00-12:00', 'FR')).toBeDefined();
  });

  it.each(['9h-18h sauf dimanche', 'tlj 10h-19h'])('are not given when it cannot read %s', (value) => {
    expect(readableHours(value, 'FR')).toBeUndefined();
  });

  it('are not given for public holidays without a country', () => {
    expect(readableHours('Mo-Sa 10:00-19:00; PH off', undefined)).toBeUndefined();
  });
});
