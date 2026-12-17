import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Leg, Ride } from '../../domain/itinerary';
import { LINE_KINDS } from '../../domain/line-kinds';
import type { Trip } from '../../domain/trip';
import { guidanceViewOf } from './guidance.presenter';
import { guidanceWords } from './guidance-words.presenter';

const A = { longitude: 2.33, latitude: 48.84 };
const B = { longitude: 2.34, latitude: 48.84 };
const C = { longitude: 2.34, latitude: 48.83 };
const D = { longitude: 2.35, latitude: 48.83 };
const CLOCK = { locale: 'en-GB', timeZone: 'Europe/Paris' };
const { legs: words } = guidanceWords;

const ride = (name: string, from: string, to: string, extra: Partial<Ride> = {}): Ride => ({
  line: { kind: 'subway', name, color: 'FFCD00', textColor: '000000' },
  from,
  to,
  headsign: 'Porte Sud',
  departure: new Date('2026-12-16T13:05:00Z'),
  arrival: new Date('2026-12-16T13:17:00Z'),
  stops: [],
  ...extra
});

const FIRST = ride('22', 'Saint-Placide', 'Vavin', {
  stops: [
    { name: 'Rennes', arrival: new Date('2026-12-16T13:08:00Z') },
    { name: 'Sèvres', arrival: new Date('2026-12-16T13:10:00Z') }
  ],
  entrance: { code: '2' },
  board: { car: 1, cars: 5 },
  exit: { code: '4' },
  stays: true,
  alerts: [
    { cause: 'TECHNICAL_PROBLEM', effect: 'SIGNIFICANT_DELAYS' },
    { cause: 'STRIKE', effect: 'NO_SERVICE', stop: 'Sèvres' }
  ]
});

const SECOND = ride('7', 'Vavin', 'Massy', { exit: { code: '3' } });

const LEGS: Itinerary['legs'] = [
  { mode: 'walk', path: [A, B], distance: 400 },
  { mode: 'transit', path: [B, C], ride: FIRST },
  { mode: 'walk', path: [C, C], duration: 240 },
  { mode: 'transit', path: [C, D], ride: SECOND },
  { mode: 'walk', path: [D, D] }
];

const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: D } };

const STOP = { at: C, after: 2, resumes: FIRST.arrival };

const routeOf = (legs: Itinerary['legs']): Itinerary => ({
  departure: FIRST.departure,
  arrival: SECOND.arrival,
  distance: 3000,
  legs,
  stop: STOP
});

const routed = (
  legs: Itinerary['legs'],
  current: number,
  trip: Trip = TRIP
): Extract<Directions, { readonly kind: 'routed' }> => ({
  ...{ kind: 'routed', mode: 'transit', bike: 'regular', lineKinds: LINE_KINDS, fastest: false, others: [] },
  routes: { transit: routeOf(legs) },
  trip,
  guidance: { kind: 'guided', route: routeOf(legs), arrival: SECOND.arrival, current, arrived: false, leavable: true }
});

const viewAt = (current: number, legs: Itinerary['legs'] = LEGS): ReturnType<typeof guidanceViewOf> =>
  guidanceViewOf(routed(legs, current), guidanceWords, CLOCK);

const line22 = words.spoken.subway('22');

describe('the panel of a walk to a line', () => {
  it('names the stop and the entrance to take', () => {
    expect(viewAt(0)?.panel.instruction).toBe(words.walkToAccess('Saint-Placide', '2'));
  });

  it('tells the length of the walk', () => {
    expect(viewAt(0)?.panel.distance).toBe('400 m');
  });

  it('names only the stop without an entrance', () => {
    expect(viewAt(6)?.panel.instruction).toBe(words.walkTo('Lune'));
  });
});

describe('the panel of a boarding', () => {
  it('names the line and its direction', () => {
    expect(viewAt(1)?.panel.instruction).toBe(words.board(line22, 'Porte Sud'));
  });

  it('shows the time of the departure as its figure', () => {
    expect(viewAt(1)?.panel.distance).toBe('14:05');
  });

  it('tells where and when it leaves, and where to board', () => {
    expect(viewAt(1)?.panel.detail).toBe(
      `${words.boardAt('Saint-Placide', '14:05')} · ${words.boardWhere(words.stations.places.front())}`
    );
  });

  it('tells only where and when it leaves without a place in the train', () => {
    expect(viewAt(4)?.panel.detail).toBe(words.boardAt('Vavin', '14:05'));
  });

  it('shows the badge of the line', () => {
    expect(viewAt(1)?.panel.badge?.text).toBe(words.badges.subway('22'));
  });

  it('warns of the traffic on the line', () => {
    expect(viewAt(1)?.panel.alert?.level).toBe('disrupted');
  });

  it('warns of nothing on a line without traffic news', () => {
    expect(viewAt(4)?.panel).not.toHaveProperty('alert');
  });
});

describe('the panel of a getting off', () => {
  it('names the stop', () => {
    expect(viewAt(2)?.panel.instruction).toBe(words.alight('Vavin'));
  });

  it('shows how many stops away it is as its figure', () => {
    expect(viewAt(2)?.panel.distance).toBe(words.stops(3));
  });

  it('tells the arrival without an exit when the visitor stays in the station', () => {
    expect(viewAt(2)?.panel.detail).toBe(`${words.stops(3)} · ${words.arrivingAt('14:17')}`);
  });

  it('tells the exit to take', () => {
    expect(viewAt(5)?.panel.detail).toBe(`${words.stops(1)} · ${words.arrivingAt('14:17')} · ${words.exitBy('3')}`);
  });
});

describe('the steps of a transit route', () => {
  it('stays in the station for a short transfer, with no figure', () => {
    expect(viewAt(3)?.steps[3]).toEqual({ instruction: words.stay(), distance: '', progress: 'current' });
  });

  it('lists the stops passed under the boarding', () => {
    expect(viewAt(0)?.steps[1]?.stops).toEqual(['Rennes', `Sèvres · ${words.closed()}`]);
  });

  it('lists no stops under a walk', () => {
    expect(viewAt(0)?.steps[0]).not.toHaveProperty('stops');
  });

  it('marks the stop asked on the way', () => {
    const viaArts: Trip = { ...TRIP, via: { kind: 'point', name: 'Arts', at: C } };
    expect(guidanceViewOf(routed(LEGS, 0, viaArts), guidanceWords, CLOCK)?.steps[3]?.instruction).toBe(
      guidanceWords.stopAt('Arts')
    );
  });

  it('marks no stop when the trip asks for none', () => {
    expect(viewAt(0)?.steps.map(({ instruction }) => instruction)).toEqual([
      words.walkToAccess('Saint-Placide', '2'),
      words.board(line22, 'Porte Sud'),
      words.alight('Vavin'),
      words.stay(),
      words.board(words.spoken.subway('7'), 'Porte Sud'),
      words.alight('Massy'),
      words.walkTo('Lune'),
      guidanceWords.arrivalAt('Lune')
    ]);
  });

  it('shows now for a walk the service gives no length for', () => {
    const unmeasured: Leg = { mode: 'walk', path: [A, B] };
    expect(viewAt(0, [unmeasured, ...LEGS.slice(1)])?.panel.distance).toBe(guidanceWords.now());
  });

  it('walks to the next line past a walk without one', () => {
    expect(viewAt(0, [LEGS[0], ...LEGS])?.panel.instruction).toBe(words.walkToAccess('Saint-Placide', '2'));
  });
});

describe('a route that is not guided', () => {
  it('has no guidance to show', () => {
    expect(guidanceViewOf({ kind: 'closed' }, guidanceWords, CLOCK)).toBeUndefined();
  });

  it('has no guidance to show while the guidance is only ready', () => {
    expect(guidanceViewOf({ ...routed(LEGS, 0), guidance: { kind: 'ready' } }, guidanceWords, CLOCK)).toBeUndefined();
  });

  it('has no guidance to show when the departure has gone', () => {
    expect(guidanceViewOf({ ...routed(LEGS, 0), guidance: { kind: 'missed' } }, guidanceWords, CLOCK)).toBeUndefined();
  });
});
