import { describe, expect, it } from 'vitest';
import { dayOf } from './device-day';

describe('the day of the device', () => {
  it('is written year, month and day', () => {
    expect(dayOf(new Date(2026, 11, 24, 12))).toBe('2026-12-24');
  });

  it('is written with two digits for a month and a day', () => {
    expect(dayOf(new Date(2026, 0, 5, 12))).toBe('2026-01-05');
  });

  it('is written with four digits for a year', () => {
    expect(dayOf(new Date(812, 0, 5, 12))).toBe('0812-01-05');
  });

  it('is that of the device at the end of its evening', () => {
    expect(dayOf(new Date(2026, 11, 24, 23, 59))).toBe('2026-12-24');
  });

  it('is that of the device at the start of its morning', () => {
    expect(dayOf(new Date(2026, 11, 25, 0, 1))).toBe('2026-12-25');
  });
});
