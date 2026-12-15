import { describe, expect, it } from 'vitest';
import type { Itinerary, Leg } from '../../domain/itinerary';
import type { Coordinates, Trip } from '../../domain/trip';
import { routeAheadOf } from './route-ahead';

const A = { longitude: 2.31, latitude: 48.84 };
const B = { longitude: 2.32, latitude: 48.84 };
const NEAR_B = { longitude: 2.3199, latitude: 48.8401 };
const C = { longitude: 2.32, latitude: 48.85 };
const D = { longitude: 2.33, latitude: 48.85 };
const E = { longitude: 2.34, latitude: 48.86 };
const SET_OFF = new Date('2026-12-15T09:00:00Z');
const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: D } };

const walk = (path: Leg['path']): Leg => ({ mode: 'walk', path });

type Paths = readonly [Leg['path'], ...Leg['path'][]];

const turningAt = (turn: Coordinates, [first, ...others]: Paths): Itinerary => ({
  departure: SET_OFF,
  arrival: SET_OFF,
  distance: 900,
  legs: [
    {
      ...walk(first),
      steps: [
        { turn: 'depart', distance: 100, at: A },
        { turn: 'left', distance: 800, at: turn }
      ]
    },
    ...others.map(walk)
  ]
});

const aheadFrom = (turn: Coordinates, paths: Paths, current = 1): readonly Leg['path'][] =>
  routeAheadOf(turningAt(turn, paths), TRIP, current).legs.map(({ path }) => path);

describe('the route ahead of the step under way', () => {
  it('is the whole route on the first step', () => {
    expect(aheadFrom(B, [[A, B, C, D]], 0)).toEqual([[A, B, C, D]]);
  });

  it('leaves out the part walked', () => {
    expect(aheadFrom(B, [[A, B, C, D]])).toEqual([[B, C, D]]);
  });

  it('starts where the step starts, near a point of the route', () => {
    expect(aheadFrom(NEAR_B, [[A, B, C, D]])).toEqual([[NEAR_B, C, D]]);
  });

  it('keeps the last stretch at the arrival', () => {
    expect(aheadFrom(D, [[A, B, C, D]])).toEqual([[D, D]]);
  });

  it('leaves out the legs walked before a stop', () => {
    expect(
      aheadFrom(C, [
        [A, B],
        [B, C, D]
      ])
    ).toEqual([[C, D]]);
  });

  it('starts with the leg after the stop when the step starts at the stop', () => {
    expect(
      aheadFrom(B, [
        [A, B],
        [B, C, D]
      ])
    ).toEqual([[B, C, D]]);
  });

  it('keeps the legs after the one under way', () => {
    expect(
      aheadFrom(C, [
        [A, B],
        [B, C, D],
        [D, E]
      ])
    ).toEqual([
      [C, D],
      [D, E]
    ]);
  });

  it('keeps the legs after the one walked', () => {
    expect(
      aheadFrom(
        B,
        [
          [A, B],
          [B, C, D]
        ],
        0
      )
    ).toEqual([
      [A, B],
      [B, C, D]
    ]);
  });
});
