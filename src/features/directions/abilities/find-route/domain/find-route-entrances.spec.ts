import { NEVER, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Directions, findRoute } from './find-route';
import type { Itinerary, Plan } from './itinerary';
import type { Coordinates, Endpoint, Trip } from './trip';

const CENTRE: Coordinates = { longitude: 0, latitude: 0 };
const NORTH: Coordinates = { longitude: 0, latitude: 0.001 };
const SOUTH: Coordinates = { longitude: 0, latitude: -0.001 };
const EAST: Coordinates = { longitude: 0.001, latitude: 0 };
const WEST: Coordinates = { longitude: -0.001, latitude: 0 };

const SQUARE: Endpoint = { kind: 'point', name: 'Square', at: CENTRE, entrances: [NORTH, SOUTH, EAST, WEST] };

const pointAt = (longitude: number, latitude: number): Endpoint => ({
  kind: 'point',
  name: 'Ailleurs',
  at: { longitude, latitude }
});

const straight: Plan = (from, to, mode, { at }): Observable<readonly Itinerary[]> =>
  of([{ departure: at, arrival: at, distance: 0, legs: [{ mode, path: [from, to] }] }]);

const shownOf = (
  trip: Trip,
  position: Observable<{ readonly kind: 'located'; readonly position: Coordinates }> = NEVER
): Directions => {
  const shown: Directions[] = [];
  findRoute({
    now: () => new Date(0),
    plan: straight,
    keptMode: () => of('walk'),
    keptBike: () => of(undefined),
    locate: () => position
  })({
    ...{
      ranks: NEVER,
      details: NEVER,
      departures: NEVER,
      steps: NEVER,
      lineKinds: NEVER,
      retries: NEVER,
      guides: NEVER,
      passes: NEVER,
      deviations: NEVER,
      reroutes: NEVER
    },
    ...{ trips: of({ trip, mode: undefined }), ends: NEVER, swaps: NEVER, modes: NEVER, bikes: NEVER, names: NEVER },
    ...{ times: NEVER, stopRemovals: NEVER }
  }).subscribe((directions) => {
    shown.push(directions);
  });
  return shown.at(-1) ?? { kind: 'closed' };
};

const tripTo = (from: Endpoint, to: Endpoint = SQUARE): Trip => ({ from, to });

const pathOf = (directions: Directions): readonly Coordinates[] =>
  directions.kind === 'routed' ? (directions.routes.walk?.legs.flatMap(({ path }) => path) ?? []) : [];

describe('a large place reached by its entrance', () => {
  it('ends the route at the entrance nearest to the start', () => {
    expect(pathOf(shownOf(tripTo(pointAt(0, -0.01)))).at(-1)).toEqual(SOUTH);
  });

  it('names the entrance by its side', () => {
    expect(shownOf(tripTo(pointAt(0, 0.01)))).toMatchObject({ trip: { to: { entrance: { side: 'north', at: NORTH } } } });
  });

  it('names an entrance to the east', () => {
    expect(shownOf(tripTo(pointAt(0.01, 0)))).toMatchObject({ trip: { to: { entrance: { side: 'east' } } } });
  });

  it('names an entrance to the west', () => {
    expect(shownOf(tripTo(pointAt(-0.01, 0)))).toMatchObject({ trip: { to: { entrance: { side: 'west' } } } });
  });

  it('names north an entrance as far north as east', () => {
    const square: Endpoint = { ...SQUARE, entrances: [{ longitude: 0.001, latitude: 0.001 }] };
    expect(shownOf(tripTo(pointAt(0, 0.01), square))).toMatchObject({ trip: { to: { entrance: { side: 'north' } } } });
  });

  it('names south an entrance further south than west', () => {
    const square: Endpoint = { ...SQUARE, entrances: [{ longitude: -0.001, latitude: -0.002 }] };
    expect(shownOf(tripTo(pointAt(0, 0.01), square))).toMatchObject({ trip: { to: { entrance: { side: 'south' } } } });
  });

  it('names south an entrance as far south as west', () => {
    const square: Endpoint = { ...SQUARE, entrances: [{ longitude: -0.001, latitude: -0.001 }] };
    expect(shownOf(tripTo(pointAt(0, 0.01), square))).toMatchObject({ trip: { to: { entrance: { side: 'south' } } } });
  });

  it('keeps the first of two entrances as near', () => {
    const square: Endpoint = { ...SQUARE, entrances: [EAST, WEST] };
    expect(pathOf(shownOf(tripTo(pointAt(0, 0.01), square))).at(-1)).toEqual(EAST);
  });

  it('counts the distance east as shorter far from the equator', () => {
    const north = { longitude: 0.01, latitude: 60.004 };
    const east = { longitude: 0.016, latitude: 60 };
    const square: Endpoint = { kind: 'point', name: 'Square', at: { longitude: 0, latitude: 60 }, entrances: [north, east] };
    expect(pathOf(shownOf(tripTo(pointAt(0.01, 60), square))).at(-1)).toEqual(east);
  });
});

describe('a large place without entrance or a start not yet known', () => {
  it('reaches the point of a place without entrance', () => {
    expect(pathOf(shownOf(tripTo(pointAt(0, -0.01), { ...SQUARE, entrances: [] }))).at(-1)).toEqual(CENTRE);
  });

  it('chooses the entrance nearest to the position of the visitor', () => {
    const position = of({ kind: 'located' as const, position: { longitude: 0.01, latitude: 0 } });
    expect(shownOf(tripTo({ kind: 'position' }), position)).toMatchObject({ trip: { to: { entrance: { side: 'east' } } } });
  });

  it('chooses no entrance while the position is on its way', () => {
    expect(shownOf(tripTo({ kind: 'position' }))).not.toHaveProperty('trip.to.entrance');
  });
});

describe('a large place on a trip with a stop', () => {
  it('reaches the destination by its entrance nearest to the stop', () => {
    const shown = shownOf({ from: pointAt(0, -0.01), via: pointAt(0.01, 0), to: SQUARE });
    expect(shown).toMatchObject({ trip: { to: { entrance: { side: 'east' } } } });
  });

  it('reaches the stop by its entrance nearest to the start', () => {
    const shown = shownOf({ from: pointAt(0, -0.01), via: SQUARE, to: pointAt(0.01, 0) });
    expect(shown).toMatchObject({ trip: { via: { entrance: { side: 'south' } } } });
  });

  it('leaves the start by its entrance nearest to the stop', () => {
    const shown = shownOf({ from: SQUARE, via: pointAt(-0.01, 0), to: pointAt(0, 0.01) });
    expect(shown).toMatchObject({ trip: { from: { entrance: { side: 'west' } } } });
  });

  it('leaves the start by its entrance nearest to the destination without a stop', () => {
    expect(pathOf(shownOf({ from: SQUARE, to: pointAt(0, 0.01) })).at(0)).toEqual(NORTH);
  });
});
