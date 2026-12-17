import { describe, expect, it } from 'vitest';
import type { Mode } from '../../../../domain/mode';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import { LINE_KINDS } from '../../domain/line-kinds';
import type { Trip } from '../../domain/trip';
import { type GuidanceWords, guidanceViewOf } from './guidance.presenter';
import { guidanceWords } from './guidance-words.presenter';

type GuidanceView = NonNullable<ReturnType<typeof guidanceViewOf>>;

const START = { longitude: 2.35, latitude: 48.85 };
const LEFT = { longitude: 2.355, latitude: 48.85 };
const RIGHT = { longitude: 2.355, latitude: 48.86 };
const LUNE = { longitude: 2.36, latitude: 48.86 };
const LEFT_AT = new Date('2026-12-15T09:00:00Z');

const said = (word: string) => (): string => word;

const words: GuidanceWords = {
  minutes: (minutes) => `${minutes} min`,
  hours: (hours) => `${hours} h`,
  turns: { depart: said('depart'), left: said('left'), right: said('right') },
  arrivalAt: (destination) => `arrival at ${destination}`,
  stopAt: (stop) => `stop at ${stop}`,
  position: said('you'),
  now: said('now'),
  arrived: said('arrived'),
  legs: guidanceWords.legs
};

const WALK: Itinerary = {
  departure: LEFT_AT,
  arrival: LEFT_AT,
  distance: 1610,
  legs: [
    {
      mode: 'walk',
      path: [START, LEFT, RIGHT, LUNE],
      steps: [
        { turn: 'depart', distance: 350, at: START },
        { turn: 'left', distance: 1240, at: LEFT },
        { turn: 'right', distance: 20, at: RIGHT }
      ]
    }
  ]
};

const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: LUNE } };

const passedTo = (
  current: number,
  mode: Mode = 'walk',
  route: Itinerary = WALK,
  trip: Trip = TRIP
): GuidanceView | undefined => {
  const directions: Directions = {
    kind: 'routed',
    trip,
    mode,
    routes: { [mode]: route },
    others: [],
    fastest: false,
    bike: 'regular',
    lineKinds: LINE_KINDS,
    guidance: { kind: 'guided', route, arrival: LEFT_AT, current, arrived: current > 2, leavable: !(current > 2) }
  };
  return guidanceViewOf(directions, words, { locale: 'en', timeZone: 'UTC' });
};

describe('a step of the guidance passed by hand', () => {
  it('shows the manoeuvre of the step chosen', () => {
    expect(passedTo(1)?.panel.instruction).toBe('right');
  });

  it('tells how far it is from the start of the step chosen', () => {
    expect(passedTo(1)?.panel.distance).toBe('1.2 km');
  });

  it('tells the manoeuvre after the step chosen', () => {
    expect(passedTo(1)?.panel.next).toBe('arrival at Lune');
  });

  it('puts the arrow where the step chosen starts', () => {
    expect(passedTo(1)?.follow.at).toEqual(LEFT);
  });

  it('turns towards the turn of the step chosen', () => {
    expect(passedTo(1)?.follow.heading).toBeCloseTo(0);
  });

  it('turns east on a step to the east', () => {
    expect(passedTo(2)?.follow.heading).toBeCloseTo(90);
  });

  it('marks the steps before it done and the steps after it coming', () => {
    expect(passedTo(1)?.steps.map(({ progress }) => progress)).toEqual(['done', 'current', 'coming']);
  });

  it('tells which step it is', () => {
    expect(passedTo(1)?.current).toBe(1);
  });

  it('shows the first manoeuvre when the step chosen is before the route', () => {
    expect(passedTo(-1)?.panel.instruction).toBe('left');
  });
});

describe('the arrival confirmed by the visitor', () => {
  it('tells the visitor has arrived', () => {
    expect(passedTo(3)?.panel.distance).toBe('arrived');
  });

  it('names the destination reached', () => {
    expect(passedTo(3)?.panel.instruction).toBe('Lune');
  });

  it('shows the sign of the arrival', () => {
    expect(passedTo(3)?.panel.sign).toBe('arrival');
  });

  it('tells no manoeuvre after it', () => {
    expect(passedTo(3)?.panel.next).toBeUndefined();
  });

  it('puts the arrow on the destination', () => {
    expect(passedTo(3)?.follow.at).toEqual(LUNE);
  });

  it('greys every step', () => {
    expect(passedTo(3)?.steps.map(({ progress }) => progress)).toEqual(['done', 'done', 'done']);
  });

  it('takes the next step away', () => {
    expect(passedTo(3)?.arrived).toBe(true);
  });

  it('is not asked at a stop', () => {
    const stopping: Itinerary = { ...WALK, stop: { at: LEFT, after: 1, resumes: LEFT_AT } };
    const via: Trip = { ...TRIP, via: { kind: 'point', name: 'Arts', at: LEFT } };
    expect(passedTo(2, 'walk', stopping, via)?.last).toBe(false);
  });

  it('is not told before it is confirmed', () => {
    expect(passedTo(2)?.arrived).toBe(false);
  });
});

describe('the ends of the steps passed by hand', () => {
  it('are the first step at the start', () => {
    expect(passedTo(0)?.first).toBe(true);
  });

  it('are not the first step once passed', () => {
    expect(passedTo(1)?.first).toBe(false);
  });

  it('are the last step at the arrival', () => {
    expect(passedTo(2)?.last).toBe(true);
  });

  it('are not the last step before the arrival', () => {
    expect(passedTo(1)?.last).toBe(false);
  });
});

describe('the closeness of the map during the guidance', () => {
  it('comes close on foot', () => {
    expect(passedTo(0)?.follow.zoom).toBe(17.6);
  });

  it('comes less close by bike', () => {
    expect(passedTo(0, 'bike')?.follow.zoom).toBe(17);
  });

  it('comes less close still by car', () => {
    expect(passedTo(0, 'car')?.follow.zoom).toBe(16.3);
  });
});

const ACROSS: Itinerary = {
  ...WALK,
  legs: [{ mode: 'walk', path: [START, LUNE], steps: [{ turn: 'depart', distance: 1300, at: START }] }]
};

describe('the way of a step across the streets', () => {
  it('turns the map north-east, the degrees of longitude shrunk by the latitude', () => {
    expect(passedTo(0, 'walk', ACROSS)?.follow.heading).toBeCloseTo(33.3, 1);
  });
});
