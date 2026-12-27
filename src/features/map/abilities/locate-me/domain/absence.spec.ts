import { describe, expect, it } from 'vitest';
import { isLongAbsence } from './absence';

describe('an absence', () => {
  it.each([
    ['short just before 10 minutes', 599_999, false],
    ['long from 10 minutes', 600_000, true],
    ['long when the app was closed since', undefined, true]
  ])('is %s', (_, absence, long) => {
    expect(isLongAbsence(absence)).toBe(long);
  });
});
