import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Leg } from '../../domain/itinerary';
import type { TripTime } from '../../domain/trip';
import { type DepartureWords, departureRowsOf } from './transit-departures.presenter';

const WORDS: DepartureWords = {
  towards: (terminus) => `to ${terminus}`,
  leavesIn: (minutes) => `in ${minutes}`,
  leavesNow: () => 'now'
};

const NOW = new Date('2026-12-09T08:00:00Z');
const CLOCK = { locale: 'en-GB', timeZone: 'Europe/Paris', now: NOW };
const P = { longitude: 2.33, latitude: 48.84 };
const Q = { longitude: 2.34, latitude: 48.85 };

const later = (minutes: number): Date => new Date(NOW.getTime() + minutes * 60_000);

const onLine = (leaves: number, headsign: string): Itinerary => {
  const ride: Leg = {
    mode: 'transit',
    path: [P, Q],
    ride: {
      line: { kind: 'bus', name: '990', color: '3D4F5C', textColor: 'FFFFFF' },
      from: 'Ash',
      to: 'Elm',
      headsign,
      departure: later(leaves),
      arrival: later(leaves + 9),
      stops: []
    }
  };
  return {
    departure: later(leaves - 2),
    arrival: later(leaves + 12),
    distance: 1800,
    legs: [{ mode: 'walk', path: [P, Q] }, ride]
  };
};

const FIRST = onLine(0, 'Mail Aubert');
const SECOND = onLine(4, 'Mail Aubert');
const THIRD = onLine(8, 'Val Vernier');

type Routed = Extract<Directions, { kind: 'routed' }>;

const opened = (chosen: Itinerary, departures: readonly [Itinerary, ...Itinerary[]], when?: TripTime): Routed => ({
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['bus'],
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Elm', at: Q }, ...(when === undefined ? {} : { when }) },
  mode: 'transit',
  routes: { transit: chosen },
  fastest: false,
  others: [],
  proposals: [{ rank: 0, route: chosen, departures }],
  detail: true
});

describe('the other departures of the proposal opened', () => {
  it('give the time, the terminus when another, when it leaves and the one chosen', () => {
    expect(departureRowsOf(opened(FIRST, [FIRST, SECOND, THIRD]), WORDS, CLOCK)).toEqual([
      { index: 0, time: '09:00', towards: '', leaves: 'now', chosen: true },
      { index: 1, time: '09:04', towards: '', leaves: 'in 4', chosen: false },
      { index: 2, time: '09:08', towards: 'to Val Vernier', leaves: 'in 8', chosen: false }
    ]);
  });

  it('mark the departure taken as chosen', () => {
    expect(departureRowsOf(opened(SECOND, [FIRST, SECOND]), WORDS, CLOCK).map(({ chosen }) => chosen)).toEqual([false, true]);
  });

  it('give the times alone at a time chosen', () => {
    const at: TripTime = { kind: 'leave', at: NOW };
    expect(departureRowsOf(opened(FIRST, [FIRST, SECOND], at), WORDS, CLOCK).map(({ leaves }) => leaves)).toEqual(['', '']);
  });

  it('leave out a departure without a line', () => {
    const walking: Itinerary = { ...FIRST, legs: [{ mode: 'walk', path: [P, Q] }] };
    expect(departureRowsOf(opened(FIRST, [FIRST, walking]), WORDS, CLOCK)).toHaveLength(1);
  });

  it('are none for a route that is no proposal', () => {
    expect(departureRowsOf({ ...opened(FIRST, [FIRST]), routes: { transit: SECOND } }, WORDS, CLOCK)).toEqual([]);
  });

  it('are none while no proposal is opened', () => {
    const { detail: _, ...closed } = opened(FIRST, [FIRST, SECOND]);
    expect(departureRowsOf(closed, WORDS, CLOCK)).toEqual([]);
  });

  it('are none when the directions are closed', () => {
    expect(departureRowsOf({ kind: 'closed' }, WORDS, CLOCK)).toEqual([]);
  });
});
