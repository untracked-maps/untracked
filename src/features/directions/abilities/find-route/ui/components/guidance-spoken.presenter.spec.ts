import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Ride, Step } from '../../domain/itinerary';
import { LINE_KINDS } from '../../domain/line-kinds';
import type { Coordinates, Trip } from '../../domain/trip';
import { type Spoken, type SpokenWords, sameSpoken, spokenOf } from './guidance-spoken.presenter';
import { guidanceWords } from './guidance-words.presenter';

const ARRIVAL = new Date('2026-12-07T14:19:00Z');
const DEPARTURE = new Date('2026-12-07T13:00:00Z');
const A = { latitude: 48.84, longitude: 2.34 };
const B = { latitude: 48.84, longitude: 2.345 };
const C = { latitude: 48.85, longitude: 2.345 };
const D = { latitude: 48.85, longitude: 2.35 };

const words: SpokenWords = {
  minutes: (minutes) => `${minutes} min`,
  hours: (hours, minutes) => `${hours} h ${minutes}`,
  turns: { depart: () => 'Head off', left: () => 'Turn left', right: () => 'Turn right' },
  arrivalAt: (destination) => `Arrive at ${destination}`,
  stopAt: (stop) => `Stop: ${stop}`,
  position: () => 'your position',
  now: () => 'Now',
  arrived: () => 'Arrived',
  spokenIn: (distance, instruction) => `In ${distance}, ${instruction}.`,
  spokenNow: (instruction) => `${instruction}.`,
  spokenOff: () => 'You have left the route.',
  spokenBoard: guidanceWords.spokenBoard,
  spokenAlight: guidanceWords.spokenAlight,
  legs: guidanceWords.legs
};

const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: D } };

const step = (turn: Step['turn'], distance: number, at: Coordinates): Step => ({ turn, distance, at });

const WALK: Itinerary = {
  departure: DEPARTURE,
  arrival: new Date(DEPARTURE.getTime() + 840_000),
  distance: 1610,
  legs: [{ mode: 'walk', path: [A, B, C, D], steps: [step('depart', 350, A), step('left', 1240, B), step('right', 20, C)] }]
};

const offAt = (off: Coordinates | undefined): { readonly off?: Coordinates } => (off === undefined ? {} : { off });

const routed = (
  current: number,
  arrival: Date = ARRIVAL,
  off?: Coordinates
): Extract<Directions, { readonly kind: 'routed' }> => ({
  guidance: { kind: 'guided', route: WALK, arrival, current, arrived: current > 2, leavable: true, ...offAt(off) },
  routes: { walk: WALK },
  trip: TRIP,
  kind: 'routed',
  mode: 'walk',
  bike: 'regular',
  lineKinds: LINE_KINDS,
  others: [],
  fastest: false
});

const routedOn = (metres: number, last = 20, current = 0): Directions => ({
  ...routed(0),
  guidance: {
    kind: 'guided',
    arrived: current > 1,
    leavable: true,
    current,
    arrival: ARRIVAL,
    route: { ...WALK, legs: [{ mode: 'walk', path: [A, B, D], steps: [step('depart', metres, A), step('left', last, B)] }] }
  }
});

const CLOCK = { locale: 'en', timeZone: 'Europe/Paris' };

const said = (directions: Directions): string | undefined => spokenOf(directions, words, CLOCK)?.sentence;

const spoken = (current: number, arrival: Date = ARRIVAL): Spoken | undefined =>
  spokenOf(routed(current, arrival), words, CLOCK);

describe('the instruction read aloud', () => {
  it('tells the distance in words, then the turn', () => {
    expect(said(routed(0))).toBe('In 350 meters, turn left.');
  });

  it('tells kilometres in words', () => {
    expect(said(routed(1))).toBe('In 1.2 kilometers, turn right.');
  });

  it('tells the instruction alone under thirty metres', () => {
    expect(said(routed(2))).toBe('Arrive at Lune.');
  });

  it('tells the distance from thirty metres', () => {
    expect(said(routedOn(30))).toBe('In 30 meters, turn left.');
  });

  it('reads the first step before the route', () => {
    expect(said(routed(-1))).toBe('In 350 meters, turn left.');
  });

  it('says the visitor has left the route', () => {
    expect(said(routed(0, ARRIVAL, D))).toBe('You have left the route.');
  });

  it('reads again once the visitor has left the route', () => {
    expect(sameSpoken(spokenOf(routed(0), words, CLOCK), spokenOf(routed(0, ARRIVAL, D), words, CLOCK))).toBe(false);
  });

  it('reads the arrival once confirmed', () => {
    expect(said(routed(3))).toBe('Arrive at Lune.');
  });

  it('reads nothing outside the guidance', () => {
    expect(said({ kind: 'closed' })).toBeUndefined();
  });

  it('reads nothing before the guidance starts', () => {
    expect(said({ ...routed(0), guidance: { kind: 'ready' } })).toBeUndefined();
  });
});

describe('the instruction read once', () => {
  it('is the same at the same step of the same guidance', () => {
    expect(sameSpoken(spoken(1), spoken(1))).toBe(true);
  });

  it('changes at another step', () => {
    expect(sameSpoken(spoken(1), spoken(2))).toBe(false);
  });

  it('changes at another step that says the same', () => {
    const before: Spoken = { started: 1, current: 1, sentence: 'Turn left.' };
    expect(sameSpoken(before, { ...before, current: 2 })).toBe(false);
  });

  it('changes with a guidance started again', () => {
    expect(sameSpoken(spoken(1), spoken(1, new Date('2026-12-07T15:00:00Z')))).toBe(false);
  });

  it('changes once the guidance ends', () => {
    expect(sameSpoken(spoken(1), undefined)).toBe(false);
  });
});

const RIDE: Ride = {
  line: { kind: 'rail', name: 'G', color: '000000', textColor: 'FFFFFF' },
  ...{ from: 'Quai', to: 'Gare', headsign: 'Nord', departure: DEPARTURE, arrival: ARRIVAL, stops: [], stays: true }
};

const RIDDEN: Itinerary = {
  ...WALK,
  legs: [
    { mode: 'walk', path: [A, B], distance: 300 },
    { mode: 'transit', path: [B, C], ride: { ...RIDE, entrance: { code: '2' } } },
    { mode: 'walk', path: [C, C] },
    { mode: 'transit', path: [C, D], ride: { ...RIDE, from: 'Gare', stays: false } }
  ]
};

const saidAlong = (current: number): string | undefined =>
  spokenOf(
    {
      ...routed(current),
      guidance: { kind: 'guided', route: RIDDEN, arrival: ARRIVAL, current, arrived: false, leavable: true }
    },
    words,
    CLOCK
  )?.sentence;

const { legs } = guidanceWords;

describe('the arrival read aloud', () => {
  it('leaves out the length of the last street', () => {
    expect(said(routedOn(100, 200, 2))).toBe('Arrive at Lune.');
  });
});

describe('the voice along a transit route', () => {
  it('reads a walk to a line without its length or its entrance', () => {
    expect(saidAlong(0)).toBe(`${legs.walkTo('Quai')}.`);
  });

  it('reads a boarding with its planned departure', () => {
    expect(saidAlong(1)).toBe(guidanceWords.spokenBoard(legs.board(legs.spoken.rail('G'), 'Nord'), '02:00 PM'));
  });

  it('reads a getting off with the stops left', () => {
    expect(saidAlong(2)).toBe(guidanceWords.spokenAlight(legs.alight('Gare'), legs.stops(1)));
  });

  it('reads a stay in the station as it is', () => {
    expect(saidAlong(3)).toBe(`${legs.stay()}.`);
  });
});
