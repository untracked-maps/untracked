import { describe, expect, it } from 'vitest';
import { boundsOf, squaresIn } from './squares';

describe('squares of the map', () => {
  it('cover an area within one of them', () => {
    expect(squaresIn({ west: 2.31, south: 48.86, east: 2.39, north: 48.89 })).toStrictEqual([{ column: 23, row: 977 }]);
  });

  it('cover an area across several of them', () => {
    expect(squaresIn({ west: 2.31, south: 48.86, east: 2.41, north: 48.91 })).toStrictEqual([
      { column: 23, row: 977 },
      { column: 23, row: 978 },
      { column: 24, row: 977 },
      { column: 24, row: 978 }
    ]);
  });

  it('cover an area west of Greenwich', () => {
    expect(squaresIn({ west: -0.05, south: 51.51, east: 0.05, north: 51.52 })).toStrictEqual([
      { column: -1, row: 1030 },
      { column: 0, row: 1030 }
    ]);
  });

  it('are about six kilometres wide and high', () => {
    expect(boundsOf({ column: 23, row: 977 })).toStrictEqual({ west: 2.3, south: 48.85, east: 2.4, north: 48.9 });
  });
});
