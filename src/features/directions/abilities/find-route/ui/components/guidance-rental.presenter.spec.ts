import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import { LINE_KINDS } from '../../domain/line-kinds';
import type { Trip } from '../../domain/trip';
import { guidanceViewOf } from './guidance.presenter';
import { spokenOf } from './guidance-spoken.presenter';
import { guidanceWords } from './guidance-words.presenter';

const A = { longitude: 2.33, latitude: 48.84 };
const B = { longitude: 2.34, latitude: 48.84 };
const C = { longitude: 2.35, latitude: 48.84 };
const D = { longitude: 2.35, latitude: 48.85 };
const E = { longitude: 2.36, latitude: 48.85 };
const CLOCK = { locale: 'en-GB', timeZone: 'Europe/Paris' };
const DEPARTURE = new Date('2026-12-16T13:00:00Z');
const { legs: words } = guidanceWords;

const RENTAL = {
  systemName: 'Vélib’',
  url: 'https://velib.test/',
  from: { name: 'Lilas', vehiclesAvailable: 3 },
  to: { name: 'Verte', vehiclesAvailable: 1 }
};

const ROUTE: Itinerary = {
  departure: DEPARTURE,
  arrival: new Date('2026-12-16T13:12:00Z'),
  distance: 976,
  legs: [
    { mode: 'walk', path: [A, B], distance: 156 },
    {
      mode: 'bike',
      path: [B, C, D],
      rental: RENTAL,
      steps: [
        { turn: 'depart', distance: 400, at: B },
        { turn: 'left', distance: 300, at: C }
      ]
    },
    { mode: 'walk', path: [D, E], distance: 120 }
  ]
};

const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: E } };

const routed = (current: number, route: Itinerary = ROUTE): Extract<Directions, { readonly kind: 'routed' }> => ({
  ...{ kind: 'routed', mode: 'bike', bike: 'shared', lineKinds: LINE_KINDS, fastest: false, others: [] },
  routes: { bike: route },
  trip: TRIP,
  guidance: { kind: 'guided', route, arrival: ROUTE.arrival, current, arrived: false, leavable: true }
});

const viewAt = (current: number, route: Itinerary = ROUTE): ReturnType<typeof guidanceViewOf> =>
  guidanceViewOf(routed(current, route), guidanceWords, CLOCK);

const saidAt = (current: number): string | undefined => spokenOf(routed(current), guidanceWords, CLOCK)?.sentence;

describe('the map of a Vélib’ route', () => {
  it('turns the map the way of the ride where the Vélib’ is taken', () => {
    expect(viewAt(1)?.follow.heading).toBeCloseTo(90, 1);
  });
});

describe('the panel of a Vélib’ route', () => {
  it('walks to the station first', () => {
    expect(viewAt(0)?.panel.instruction).toBe(words.walkToStation('Lilas'));
  });

  it('measures the walk to the station', () => {
    expect(viewAt(0)?.panel.distance).toBe('160 m');
  });

  it('takes a Vélib’ at one station to drop it at another', () => {
    expect(viewAt(1)?.panel.instruction).toBe(words.take('Vélib’', 'Lilas', 'Verte'));
  });

  it('marks the step where the Vélib’ is taken', () => {
    expect(viewAt(1)?.panel.sign).toBe('take');
  });

  it('takes the Vélib’ now', () => {
    expect(viewAt(1)?.panel.distance).toBe(guidanceWords.now());
  });

  it('turns along the ride as the service says', () => {
    expect(viewAt(2)?.panel.instruction).toBe(guidanceWords.turns.left());
  });

  it('measures the ride to the turn', () => {
    expect(viewAt(2)?.panel.distance).toBe('400 m');
  });

  it('drops the Vélib’ at the station of the end', () => {
    expect(viewAt(3)?.panel.instruction).toBe(words.drop('Vélib’', 'Verte'));
  });

  it('measures the ride to the drop', () => {
    expect(viewAt(3)?.panel.distance).toBe('300 m');
  });

  it('walks to the destination after the drop', () => {
    expect(viewAt(4)?.panel.instruction).toBe(words.walkTo('Lune'));
  });
});

describe('a Vélib’ ride the service gives no turn for', () => {
  const plain: Itinerary = {
    ...ROUTE,
    legs: [{ mode: 'bike', path: [B, D], rental: RENTAL, distance: 500 }]
  };

  it('drops the Vélib’ after the whole ride', () => {
    expect(viewAt(1, plain)?.panel.distance).toBe('500 m');
  });

  it('drops the Vélib’ right away when the service gives no length', () => {
    expect(viewAt(1, { ...plain, legs: [{ mode: 'bike', path: [B, D], rental: RENTAL }] })?.panel.distance).toBe(
      guidanceWords.now()
    );
  });
});

describe('a Vélib’ ride that starts with a turn', () => {
  const turning: Itinerary = {
    ...ROUTE,
    legs: [{ mode: 'bike', path: [B, C, D], rental: RENTAL, steps: [{ turn: 'right', distance: 200, at: B }] }]
  };

  it('keeps the turn', () => {
    expect(viewAt(1, turning)?.panel.instruction).toBe(guidanceWords.turns.right());
  });
});

describe('a Vélib’ ride with several turns', () => {
  const winding: Itinerary = {
    ...ROUTE,
    legs: [
      {
        mode: 'bike',
        path: [B, C, D],
        rental: RENTAL,
        steps: [
          { turn: 'depart', distance: 400, at: B },
          { turn: 'left', distance: 300, at: C },
          { turn: 'right', distance: 700, at: D }
        ]
      }
    ]
  };

  it('drops the Vélib’ after the last turn', () => {
    expect(viewAt(3, winding)?.panel.distance).toBe('700 m');
  });
});

describe('the note of a Vélib’ route', () => {
  it('is given on a Vélib’ route', () => {
    expect(viewAt(0)?.rented).toBe(true);
  });

  it('is not given without a Vélib’', () => {
    expect(viewAt(0, { ...ROUTE, legs: [{ mode: 'bike', path: [A, E] }] })?.rented).toBe(false);
  });
});

describe('the voice along a Vélib’ route', () => {
  it('reads the walk to the station', () => {
    expect(saidAt(0)).toBe(guidanceWords.spokenNow(words.walkToStation('Lilas')));
  });

  it('reads the drop with the length of the ride left', () => {
    expect(saidAt(3)).toBe(guidanceWords.spokenIn('300 metres', 'drop the Vélib’ at Verte'));
  });
});

describe('the steps of a Vélib’ route', () => {
  it('give no length where the Vélib’ is taken', () => {
    expect(viewAt(0)?.steps[1]?.distance).toBe('');
  });

  it('measure the walk to the station', () => {
    expect(viewAt(0)?.steps[0]?.distance).toBe('160 m');
  });
});
