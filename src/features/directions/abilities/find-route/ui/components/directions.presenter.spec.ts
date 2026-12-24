import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import type { Endpoint, Side, Trip } from '../../domain/trip';
import { nameOf, routePointsOf, sheetSubjectOf, tabsOf, tripOf, type Words, walkingTimeOf } from './directions.presenter';

const WORDS: Words = {
  minutes: (minutes) => `${minutes} min`,
  hours: (hours, minutes) => `${hours} h ${minutes}`,
  arrival: (time, distance) => `${time} ${distance}`,
  departure: (time, distance) => `from ${time} ${distance}`
};

const START = { longitude: 2.33, latitude: 48.86 };
const CORNER = { longitude: 2.34, latitude: 48.86 };
const STATION = { longitude: 2.34, latitude: 48.87 };
const END = { longitude: 2.35, latitude: 48.87 };

const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Boulangerie Lune', at: END } };

const DEPARTURE = new Date(2026, 11, 7, 14, 0);

const TWELVE_MINUTES = new Date(2026, 11, 7, 14, 12);

const WALK: Itinerary = {
  departure: DEPARTURE,
  arrival: TWELVE_MINUTES,
  distance: 900,
  legs: [{ mode: 'walk', path: [START, END] }]
};

const TRANSIT: Itinerary = {
  ...WALK,
  legs: [
    { mode: 'walk', path: [START, CORNER] },
    { mode: 'transit', path: [CORNER, STATION] }
  ]
};

const ROUTED: Directions = {
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  mode: 'walk',
  trip: TRIP,
  routes: { walk: WALK },
  fastest: false,
  others: []
};

describe('the tabs of the directions', () => {
  it('give the duration of each mode computed, in order', () => {
    expect(tabsOf(ROUTED, WORDS)).toEqual([
      { mode: 'walk', duration: '12 min' },
      { mode: 'bike', duration: undefined },
      { mode: 'transit', duration: undefined },
      { mode: 'car', duration: undefined }
    ]);
  });

  it('give an empty duration to a mode without route', () => {
    expect(tabsOf({ ...ROUTED, unrouted: { car: 'down' } }, WORDS).at(-1)).toEqual({ mode: 'car', duration: '' });
  });

  it('give no duration while the start is needed', () => {
    expect(
      tabsOf({ kind: 'start-needed', mode: 'walk', trip: TRIP, field: 'from' }, WORDS).map(({ duration }) => duration)
    ).toEqual([undefined, undefined, undefined, undefined]);
  });
});

describe('the time on foot', () => {
  it('is the time of the walking route', () => {
    expect(walkingTimeOf(ROUTED, WORDS)).toBe('12 min');
  });

  it('is empty without a walking route', () => {
    expect(walkingTimeOf({ ...ROUTED, routes: {} }, WORDS)).toBe('');
  });
});

describe('the name of an end', () => {
  it('is the name of the point', () => {
    expect(nameOf(TRIP.to, 'Votre position')).toBe('Boulangerie Lune');
  });

  it('is the words given for the position', () => {
    expect(nameOf(TRIP.from, 'Votre position')).toBe('Votre position');
  });
});

describe('the name of an end reached by an entrance', () => {
  const entered = (side: Side): Endpoint => ({
    kind: 'point',
    name: 'Square',
    at: START,
    entrance: { side, at: START }
  });

  it('names the north entrance', () => {
    expect(nameOf(entered('north'), '')).toBe('Square, north entrance');
  });

  it('names the south entrance', () => {
    expect(nameOf(entered('south'), '')).toBe('Square, south entrance');
  });

  it('names the east entrance', () => {
    expect(nameOf(entered('east'), '')).toBe('Square, east entrance');
  });

  it('names the west entrance', () => {
    expect(nameOf(entered('west'), '')).toBe('Square, west entrance');
  });
});

describe('the points of the routes shown', () => {
  it('follow every leg of the route chosen, then the other routes', () => {
    expect(routePointsOf({ chosen: TRANSIT, others: [{ rank: 1, route: WALK }] })).toEqual([
      START,
      CORNER,
      CORNER,
      STATION,
      START,
      END
    ]);
  });
});

describe('the points of a step framed', () => {
  it('follow its leg alone', () => {
    expect(routePointsOf({ chosen: TRANSIT, others: [{ rank: 1, route: WALK }], step: 1 })).toEqual([CORNER, STATION]);
  });

  it('follow the whole trip beyond the legs of the route', () => {
    expect(routePointsOf({ chosen: TRANSIT, others: [], step: 2 })).toEqual([START, CORNER, CORNER, STATION]);
  });
});

describe('the subject of the sheet of the directions', () => {
  const Lune = { longitude: 2.36, latitude: 48.86 };

  const to = { kind: 'point', name: 'Lune', at: Lune } as const;

  it('stays the same when the name of a point arrives', () => {
    expect(sheetSubjectOf({ ...TRIP, to: { ...to, name: 'Point sélectionné' } }, false)).toBe(
      sheetSubjectOf({ ...TRIP, to }, false)
    );
  });

  it('changes with each point of the trip', () => {
    const point = { ...to, at: { longitude: 2.31, latitude: 48.81 } };
    const trips = [TRIP, { ...TRIP, from: point }, { ...TRIP, via: point }, { ...TRIP, to: point }];
    expect(new Set(trips.map((trip) => sheetSubjectOf(trip, false))).size).toBe(4);
  });

  it('tells the position, the lack of a stop, the coordinates of a point and the detail', () => {
    expect(sheetSubjectOf({ from: { kind: 'position' }, to }, true)).toBe('position undefined 2.36,48.86 true');
  });
});

describe('the trip of the directions', () => {
  it('is the trip shown', () => {
    expect(tripOf(ROUTED)).toBe(TRIP);
  });

  it('is absent once the directions are closed', () => {
    expect(tripOf({ kind: 'closed' })).toBeUndefined();
  });
});
