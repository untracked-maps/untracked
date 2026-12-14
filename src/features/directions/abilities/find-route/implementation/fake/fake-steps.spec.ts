import { describe, expect, it } from 'vitest';
import { stepsAlong } from './fake-steps';

describe('the steps along a fake path', () => {
  it('leaves out a stretch shorter than a metre', () => {
    expect(
      stepsAlong([
        { longitude: 2.35, latitude: 48.85 },
        { longitude: 2.35, latitude: 48.850_003 },
        { longitude: 2.351, latitude: 48.850_003 }
      ])
    ).toEqual([{ turn: 'depart', distance: 73, at: { longitude: 2.35, latitude: 48.850_003 } }]);
  });
});
