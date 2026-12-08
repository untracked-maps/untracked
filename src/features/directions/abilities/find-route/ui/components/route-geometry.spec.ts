import { describe, expect, it } from 'vitest';
import { apartFromRoute, middleOf } from './route-geometry';

const ROUTE = [
  { longitude: 1, latitude: 60 },
  { longitude: 3, latitude: 61 }
] as const;

describe('how far a point lies from a route', () => {
  it('measures across the route, eastward distances shrunk with the latitude', () => {
    expect(apartFromRoute({ longitude: 2, latitude: 61 }, ROUTE)).toBeCloseTo(0.348_058_538, 9);
  });

  it('measures from the start before the route', () => {
    expect(apartFromRoute({ longitude: 0, latitude: 59 }, ROUTE)).toBeCloseTo(1.124_839_641, 9);
  });

  it('measures from the end beyond the route', () => {
    expect(apartFromRoute({ longitude: 4, latitude: 62 }, ROUTE)).toBeCloseTo(1.104_718_764, 9);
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
