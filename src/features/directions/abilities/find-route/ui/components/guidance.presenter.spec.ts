import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Leg, Step } from '../../domain/itinerary';
import { LINE_KINDS } from '../../domain/line-kinds';
import type { Coordinates, Trip } from '../../domain/trip';
import { type GuidanceWords, guidanceViewOf } from './guidance.presenter';

type GuidanceView = NonNullable<ReturnType<typeof guidanceViewOf>>;

const A = { longitude: 2.35, latitude: 48.85 };
const B = { longitude: 2.355, latitude: 48.85 };
const C = { longitude: 2.355, latitude: 48.86 };
const D = { longitude: 2.36, latitude: 48.86 };
const DEPARTURE = new Date('2026-12-07T13:00:00Z');
const STARTED = new Date('2026-12-07T14:05:00Z');
const MINUTE = 60_000;

const words: GuidanceWords = {
  minutes: (minutes) => `${minutes} min`,
  hours: (hours, minutes) => `${hours} h ${minutes}`,
  turns: { depart: () => 'depart', left: () => 'left', right: () => 'right' },
  arrivalAt: (destination) => `arrival at ${destination}`,
  stopAt: (stop) => `stop at ${stop}`,
  position: () => 'your position',
  now: () => 'now',
  arrived: () => 'arrived'
};

const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: D } };
const WITH_STOP: Trip = { ...TRIP, via: { kind: 'point', name: 'Arts', at: C } };

const step = (turn: Step['turn'], distance: number, at: Coordinates): Step => ({ turn, distance, at });

const leg = (steps?: readonly Step[], path: Leg['path'] = [A, B, C, D]): Leg => ({
  mode: 'walk',
  path,
  ...(steps === undefined ? {} : { steps })
});

const route = (legs: Itinerary['legs'], minutes = 14, extra: Partial<Itinerary> = {}): Itinerary => ({
  departure: DEPARTURE,
  arrival: new Date(DEPARTURE.getTime() + minutes * MINUTE),
  distance: 1100,
  legs,
  ...extra
});

const TURNING = route([leg([step('depart', 350, A), step('left', 1240, B), step('right', 20, C)])]);

const guided = (walk: Itinerary, trip: Trip = TRIP): Extract<Directions, { readonly kind: 'routed' }> => ({
  guidance: { kind: 'guided', route: walk, arrival: new Date(STARTED.getTime() + 14 * MINUTE), current: 0, arrived: false },
  routes: { walk },
  trip,
  kind: 'routed',
  mode: 'walk',
  bike: 'regular',
  lineKinds: LINE_KINDS,
  others: [],
  fastest: false
});

const viewOf = (directions: Directions): GuidanceView | undefined =>
  guidanceViewOf(directions, words, { locale: 'en', timeZone: 'UTC' });

const panelOf = (walk: Itinerary, trip: Trip = TRIP): GuidanceView['panel'] | undefined => viewOf(guided(walk, trip))?.panel;

describe('the panel of the guidance', () => {
  it('shows the first turn after the start', () => {
    expect(panelOf(TURNING)?.instruction).toBe('left');
  });

  it('draws the sign of the first turn', () => {
    expect(panelOf(TURNING)?.sign).toBe('left');
  });

  it('tells how far the first turn is from the start', () => {
    expect(panelOf(TURNING)?.distance).toBe('350 m');
  });

  it('tells the turn after it', () => {
    expect(panelOf(TURNING)?.next).toBe('right');
  });

  it('says now when the turn is under 30 metres away', () => {
    expect(panelOf(route([leg([step('depart', 20, A), step('left', 300, B)])]))?.distance).toBe('now');
  });

  it('gives the distance in metres from 30 metres', () => {
    expect(panelOf(route([leg([step('depart', 30, A), step('left', 300, B)])]))?.distance).toBe('30 m');
  });
});

describe('the arrival in the panel of the guidance', () => {
  it('comes after the last turn', () => {
    expect(panelOf(route([leg([step('depart', 350, A), step('left', 420, B)])]))?.next).toBe('arrival at Lune');
  });

  it('shows the arrival at once on a route without turn', () => {
    expect(panelOf(route([leg([step('depart', 420, A)])]))?.instruction).toBe('arrival at Lune');
  });

  it('draws the sign of the arrival', () => {
    expect(panelOf(route([leg([step('depart', 420, A)])]))?.sign).toBe('arrival');
  });

  it('tells the distance left to the arrival', () => {
    expect(panelOf(route([leg([step('depart', 420, A)])]))?.distance).toBe('420 m');
  });

  it('tells nothing after the arrival', () => {
    expect(panelOf(route([leg([step('depart', 420, A)])]))?.next).toBeUndefined();
  });

  it('measures the whole route when the service gives no step', () => {
    expect(panelOf(route([leg()]))?.distance).toBe('1.1 km');
  });

  it('names the arrival at the position of the visitor', () => {
    expect(panelOf(route([leg()]), { ...TRIP, to: { kind: 'position' } })?.instruction).toBe('arrival at your position');
  });
});

const STOPPING = route([leg([step('depart', 100, A)], [A, B]), leg([step('depart', 200, B)], [B, D])], 14, {
  stop: { at: B, after: 1, resumes: DEPARTURE }
});

describe('the stop in the panel of the guidance', () => {
  it('is a step of its own', () => {
    expect(panelOf(STOPPING, WITH_STOP)?.instruction).toBe('stop at Arts');
  });

  it('comes before the arrival, measured from the steps after it', () => {
    expect(panelOf(STOPPING, WITH_STOP)?.next).toBe('arrival at Lune');
  });

  it('is measured from the last step before it', () => {
    expect(panelOf(STOPPING, WITH_STOP)?.distance).toBe('100 m');
  });

  it('is left out when the trip does not hold it', () => {
    expect(panelOf(STOPPING)?.instruction).toBe('arrival at Lune');
  });
});

describe('the map during the guidance', () => {
  it('follows the arrow from where the step starts', () => {
    expect(viewOf(guided(TURNING))?.follow.at).toEqual(A);
  });

  it('turns towards the turn of the step', () => {
    expect(viewOf(guided(TURNING))?.follow.heading).toBeCloseTo(90);
  });

  it('starts at the start of the route when the service gives no step', () => {
    expect(viewOf(guided(route([leg(undefined, [A, B]), leg(undefined, [B, D])])))?.follow.at).toEqual(A);
  });

  it('starts the leg after a stop from where the stop leaves', () => {
    const legs: Itinerary['legs'] = [leg([step('depart', 100, A)], [A, B]), leg(undefined, [B, D])];
    expect(viewOf(guided(route(legs, 14, { stop: { at: B, after: 1, resumes: DEPARTURE } }), WITH_STOP))?.follow.at).toEqual(A);
  });
});

describe('the steps of the guidance', () => {
  it('list every manoeuvre up to the arrival, with the distance that leads to it, the one under way marked', () => {
    expect(viewOf(guided(TURNING))?.steps).toEqual([
      { instruction: 'left', distance: '350 m', progress: 'current' },
      { instruction: 'right', distance: '1.2 km', progress: 'coming' },
      { instruction: 'arrival at Lune', distance: '20 m', progress: 'coming' }
    ]);
  });
});

describe('the bar of the guidance', () => {
  it('tells when the visitor arrives', () => {
    expect(viewOf(guided(TURNING))?.arrival).toBe('02:19 PM');
  });

  it('tells how long the route takes', () => {
    expect(viewOf(guided(TURNING))?.duration).toBe('14 min');
  });

  it('tells hours and minutes from an hour', () => {
    expect(viewOf(guided(route([leg()], 75)))?.duration).toBe('1 h 15');
  });

  it('tells how long the route is', () => {
    expect(viewOf(guided(TURNING))?.distance).toBe('1.1 km');
  });
});

describe('a route that is not guided', () => {
  it('has no guidance to show', () => {
    expect(viewOf({ kind: 'closed' })).toBeUndefined();
  });

  it('has no guidance to show while the guidance is only ready', () => {
    expect(viewOf({ ...guided(TURNING), guidance: { kind: 'ready' } })).toBeUndefined();
  });
});
