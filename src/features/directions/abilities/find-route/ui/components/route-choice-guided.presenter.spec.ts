import { describe, expect, it } from 'vitest';
import type { Itinerary } from '../../domain/itinerary';
import { routesOnMapOf } from './route-choice.presenter';

const HOME = { longitude: 2.35, latitude: 48.85 };
const STATION = { longitude: 2.36, latitude: 48.86 };
const LUNE = { longitude: 2.37, latitude: 48.86 };

const NOON = new Date('2026-12-07T12:00:00Z');

const RIDDEN: Itinerary = {
  departure: NOON,
  arrival: NOON,
  distance: 1500,
  legs: [
    { mode: 'transit', path: [HOME, STATION] },
    { mode: 'walk', path: [STATION, LUNE] }
  ]
};

describe('the route guided on the map', () => {
  it('keeps the whole route beside the part ahead', () => {
    expect(
      routesOnMapOf({
        kind: 'routed',
        bike: 'regular',
        lineKinds: ['subway'],
        mode: 'transit',
        trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: LUNE } },
        routes: { transit: RIDDEN },
        fastest: false,
        others: [],
        guidance: { kind: 'guided', route: RIDDEN, arrival: NOON, current: 0, arrived: false, leavable: true }
      })?.whole
    ).toBe(RIDDEN);
  });
});
