import { describe, expect, it } from 'vitest';
import { carsOf, widthOf } from './train-cars.presenter';

describe('the cars of the train drawn', () => {
  it('put the front of the train on the right', () => {
    expect(carsOf(1, 3).map(({ head }) => head)).toEqual([false, false, true]);
  });

  it('colour the car where to board, counted from the front', () => {
    expect(carsOf(1, 3).map(({ chosen }) => chosen)).toEqual([false, false, true]);
  });

  it('space the cars by twenty-five', () => {
    expect(carsOf(2, 3).map(({ x }) => x)).toEqual([0, 25, 50]);
  });

  it('draw two cars at least', () => {
    expect(carsOf(1, 1)).toHaveLength(2);
  });

  it('draw ten cars at most', () => {
    expect(carsOf(1, 12)).toHaveLength(10);
  });

  it('are as wide as the cars and a margin', () => {
    expect(widthOf(5)).toBe(129);
  });
});
