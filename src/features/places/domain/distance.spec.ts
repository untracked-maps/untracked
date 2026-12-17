import { describe, expect, it } from 'vitest';
import { metresBetween } from './distance';

describe('the distance between two points', () => {
  it('is nothing between a point and itself', () => {
    expect(metresBetween({ longitude: 2.35, latitude: 48.85 }, { longitude: 2.35, latitude: 48.85 })).toBe(0);
  });
  it('follows the meridian', () => {
    expect(metresBetween({ longitude: 2.35, latitude: 48.85 }, { longitude: 2.35, latitude: 48.86 })).toBeCloseTo(1111.95, 2);
  });
  it('shrinks along a parallel away from the equator', () => {
    expect(metresBetween({ longitude: 2.35, latitude: 48.85 }, { longitude: 2.36, latitude: 48.85 })).toBeCloseTo(731.7, 1);
  });
  it('combines the meridian and the parallel', () => {
    expect(metresBetween({ longitude: 2.36, latitude: 48.86 }, { longitude: 2.35, latitude: 48.85 })).toBeCloseTo(1331.06, 2);
  });
});
