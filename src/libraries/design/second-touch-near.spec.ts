import { describe, expect, it } from 'vitest';
import { isSecondTouch } from './second-touch';

type Touch = Parameters<typeof isSecondTouch>[0];

const FIRST: Touch = { timeStamp: 1000, clientX: 100, clientY: 200 };

const followedBy = (second: Partial<Touch>): boolean => isSecondTouch(FIRST, { ...FIRST, timeStamp: 1100, ...second }, 300);

describe('the second touch of a double touch', () => {
  it('comes soon, at the same point', () => {
    expect(followedBy({})).toBe(true);
  });

  it('comes before the time is up', () => {
    expect(followedBy({ timeStamp: 1299 })).toBe(true);
  });

  it('is a touch of its own once the time is up', () => {
    expect(followedBy({ timeStamp: 1300 })).toBe(false);
  });

  it('lands within 30 pixels in every direction', () => {
    expect(followedBy({ clientX: 118, clientY: 176 })).toBe(true);
  });

  it('is a touch of its own farther across', () => {
    expect(followedBy({ clientX: 131 })).toBe(false);
  });

  it('is a touch of its own farther up', () => {
    expect(followedBy({ clientY: 169 })).toBe(false);
  });
});
