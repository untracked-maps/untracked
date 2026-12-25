import { describe, expect, it } from 'vitest';
import { apartFromRoute, middleOf, roundedCorners } from './route-geometry';

const ROUTE = [
  { longitude: 1, latitude: 60 },
  { longitude: 3, latitude: 62 }
] as const;

describe('how far a point lies from a route', () => {
  it('measures across the route, eastward distances shrunk with the latitude', () => {
    expect(apartFromRoute({ longitude: 2, latitude: 62 }, ROUTE)).toBeCloseTo(0.424_969_303, 9);
  });

  it('measures from the start before the route', () => {
    expect(apartFromRoute({ longitude: 0, latitude: 59 }, ROUTE)).toBeCloseTo(1.124_839_641, 9);
  });

  it('measures from the end beyond the route', () => {
    expect(apartFromRoute({ longitude: 4, latitude: 63 }, ROUTE)).toBeCloseTo(1.098_229_199, 9);
  });

  it('measures from the single point of a route', () => {
    expect(apartFromRoute({ longitude: 1, latitude: 61 }, [{ longitude: 1, latitude: 60 }])).toBeCloseTo(1, 9);
  });
});

describe('the middle of a route', () => {
  it('lies halfway along the route, eastward distances shrunk with the latitude', () => {
    expect(
      middleOf([
        { longitude: 0, latitude: 60 },
        { longitude: 2, latitude: 60 },
        { longitude: 2, latitude: 62 }
      ])
    ).toEqual({ longitude: 2, latitude: 60.5 });
  });

  it('passes over a stretch without length', () => {
    expect(
      middleOf([
        { longitude: 0, latitude: 60 },
        { longitude: 0, latitude: 60 },
        { longitude: 0, latitude: 62 }
      ])
    ).toEqual({ longitude: 0, latitude: 61 });
  });

  it('is the single point of a route', () => {
    expect(middleOf([{ longitude: 1, latitude: 60 }])).toEqual({ longitude: 1, latitude: 60 });
  });
});

describe('the corners of a route', () => {
  const Start = { longitude: 0, latitude: 0 };
  const Corner = { longitude: 0.01, latitude: 0 };
  const End = { longitude: 0.01, latitude: 0.01 };

  const inMetres = (points: ReturnType<typeof roundedCorners>): readonly (readonly [number, number])[] =>
    points.map(({ longitude, latitude }) => [
      Number(((longitude - Corner.longitude) * 111_320).toFixed(3)),
      Number((latitude * 111_320).toFixed(3))
    ]);

  it('leave a straight line as it is', () => {
    expect(roundedCorners([Start, Corner])).toEqual([Start, Corner]);
  });

  it('are curved from ten metres before to ten metres after', () => {
    expect(inMetres(roundedCorners([Start, Corner, End])).slice(1, -1)).toEqual([
      [-10, 0],
      [-5.625, 0.625],
      [-2.5, 2.5],
      [-0.625, 5.625],
      [0, 10]
    ]);
  });

  it('are curved from ten metres before, away from the equator too', () => {
    const [, first] = roundedCorners([
      { longitude: 0, latitude: 59.99 },
      { longitude: 0, latitude: 60 },
      { longitude: 0.02, latitude: 60 }
    ]);
    expect((60 - (first?.latitude ?? Number.NaN)) * 111_320).toBeCloseTo(10, 3);
  });

  it('are cut at most halfway along a short stretch', () => {
    const near = { longitude: 0.01 - 8 / 111_320, latitude: 0 };
    expect(inMetres(roundedCorners([near, Corner, End]))[1]).toEqual([-4, 0]);
  });

  it('stay in place where a point comes twice', () => {
    expect(roundedCorners([Corner, Corner, Corner])[1]).toEqual(Corner);
  });
});
