import { NEVER, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Directions, findRoute } from './find-route';
import type { Itinerary, Leg, Ride } from './itinerary';

const HERE = { longitude: 2.35, latitude: 48.85 };
const LUNE = { longitude: 2.36, latitude: 48.86 };
const NOW = new Date('2026-12-07T14:00:00Z');

const rideOn = (name: string): Leg => ({
  mode: 'transit',
  path: [HERE, LUNE],
  ride: {
    line: { kind: 'subway', name, color: '000000', textColor: 'FFFFFF' },
    from: 'Quai',
    to: 'Gare',
    headsign: 'Terminus',
    departure: NOW,
    arrival: NOW,
    stops: [],
    entrance: { code: '1' },
    exit: { code: '4', name: 'Mail des Sorbiers' },
    board: { car: 5, cars: 5 }
  }
});

const walkOf = (seconds?: number): Leg => ({
  mode: 'walk',
  path: [LUNE, LUNE],
  ...(seconds === undefined ? {} : { duration: seconds })
});

const routeOf = (...between: readonly Leg[]): Itinerary => ({
  departure: NOW,
  arrival: NOW,
  distance: 1000,
  legs: [walkOf(120), rideOn('21'), ...between, rideOn('22'), walkOf(120)]
});

const stoppedAfter = (after: number): Itinerary => ({
  ...routeOf(walkOf(120), walkOf(120)),
  stop: { at: LUNE, after, resumes: NOW }
});

const SINGLE: Itinerary = { departure: NOW, arrival: NOW, distance: 1000, legs: [walkOf(120), rideOn('22')] };

const routedWith = (route: Itinerary): Directions | undefined => {
  const seen: Directions[] = [];
  findRoute({
    plan: (_from, _to, mode) => (mode === 'walk' ? NEVER : of([route])),
    now: () => NOW,
    locate: () => of({ kind: 'located', position: HERE }),
    keptMode: () => of('transit'),
    keptBike: () => of(undefined)
  })({
    trips: of({ trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: LUNE } }, mode: undefined }),
    times: NEVER,
    swaps: NEVER,
    stopRemovals: NEVER,
    retries: NEVER,
    guides: NEVER,
    passes: NEVER,
    deviations: NEVER,
    reroutes: NEVER,
    steps: NEVER,
    ranks: NEVER,
    names: NEVER,
    modes: NEVER,
    lineKinds: NEVER,
    ends: NEVER,
    details: NEVER,
    departures: NEVER,
    bikes: NEVER
  }).subscribe((one) => {
    seen.push(one);
  });
  return seen.at(-1);
};

const ridesOf = (route: Itinerary): readonly (Ride | undefined)[] => {
  const directions = routedWith(route);
  return directions?.kind === 'routed'
    ? (directions.routes.transit?.legs ?? []).flatMap(({ ride }) => (ride === undefined ? [] : [ride]))
    : [];
};

describe('the stations told on the rides of a transit trip', () => {
  it('stay in the station for a transfer under ten minutes of walk', () => {
    expect(ridesOf(routeOf(walkOf(540))).map((ride) => ride?.stays)).toEqual([true, undefined]);
  });

  it('give no exit to a ride whose transfer stays in the station', () => {
    expect(ridesOf(routeOf(walkOf(540)))[0]?.exit).toBeUndefined();
  });

  it('give no entrance to the ride after a transfer that stays in the station', () => {
    expect(ridesOf(routeOf(walkOf(540)))[1]?.entrance).toBeUndefined();
  });

  it('keep the car where to board through a transfer that stays in the station', () => {
    expect(ridesOf(routeOf(walkOf(540)))[0]?.board).toEqual({ car: 5, cars: 5 });
  });

  it('leave the station for a transfer of ten minutes of walk', () => {
    expect(ridesOf(routeOf(walkOf(600))).map((ride) => ride?.exit?.code)).toEqual(['4', '4']);
  });

  it('count a walk of unknown length as none', () => {
    expect(ridesOf(routeOf(walkOf())).map((ride) => ride?.stays)).toEqual([true, undefined]);
  });

  it('add the walks of a transfer', () => {
    expect(ridesOf(routeOf(walkOf(300), walkOf(300))).map((ride) => ride?.entrance?.code)).toEqual(['1', '1']);
  });

  it('leave a trip of one ride as the service gives it', () => {
    expect(ridesOf(SINGLE)[0]).toBe(SINGLE.legs[1]?.ride);
  });
});

describe('the stations told on the rides of a transit trip with a stop', () => {
  it('leave the station for a stop between the two rides', () => {
    expect(ridesOf(stoppedAfter(3)).map((ride) => ride?.exit?.code)).toEqual(['4', '4']);
  });

  it('enter the station again after a stop between the two rides', () => {
    expect(ridesOf(stoppedAfter(3)).map((ride) => ride?.entrance?.code)).toEqual(['1', '1']);
  });

  it('leave the station for a stop at the door of the next ride', () => {
    expect(ridesOf(stoppedAfter(4)).map((ride) => ride?.stays)).toEqual([undefined, undefined]);
  });

  it('stay in the station for a transfer after the stop', () => {
    expect(ridesOf(stoppedAfter(1)).map((ride) => ride?.stays)).toEqual([true, undefined]);
  });

  it('stay in the station for a transfer before the stop', () => {
    expect(ridesOf(stoppedAfter(5)).map((ride) => ride?.stays)).toEqual([true, undefined]);
  });
});
