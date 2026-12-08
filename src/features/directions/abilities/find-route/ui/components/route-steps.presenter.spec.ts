import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import type { Trip } from '../../domain/trip';
import { stepsOf } from './route-steps.presenter';
import { routeWords } from './route-words.presenter';

const START = { longitude: 2.35, latitude: 48.85 };
const END = { longitude: 2.36, latitude: 48.86 };
const DEPARTURE = new Date('2026-12-07T13:00:00Z');
const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Boulangerie Lune', at: END } };

const WITH_STEPS: Itinerary = {
  departure: DEPARTURE,
  arrival: new Date(DEPARTURE.getTime() + 18 * 60_000),
  distance: 1500,
  legs: [
    { mode: 'walk', path: [START, END], steps: [{ turn: 'depart', distance: 344 }] },
    { mode: 'walk', path: [END, START], steps: [{ turn: 'left', distance: 1180 }] }
  ]
};

const routedWith = (walk: Itinerary, trip: Trip = TRIP): Directions => ({
  kind: 'routed',
  mode: 'walk',
  trip,
  routes: { walk },
  fastest: false,
  others: []
});

const linesOf = (directions: Directions): readonly (readonly [string, string | undefined])[] =>
  stepsOf(directions, routeWords, 'en').map(({ text, distance }) => [text, distance]);

describe('the steps of the route chosen', () => {
  it('give each turn of every leg with its length, then the arrival', () => {
    expect(linesOf(routedWith(WITH_STEPS))).toEqual([
      ['Head off', '340 m'],
      ['Turn left', '1.2 km'],
      ['Arrive at Boulangerie Lune', undefined]
    ]);
  });

  it('end at the position of the visitor when it is the destination', () => {
    expect(linesOf(routedWith(WITH_STEPS, { from: TRIP.to, to: { kind: 'position' } })).at(-1)).toEqual([
      'Arrive at Your position',
      undefined
    ]);
  });

  it('are absent from a route without steps', () => {
    expect(linesOf(routedWith({ ...WITH_STEPS, legs: [{ mode: 'walk', path: [START, END] }] }))).toEqual([]);
  });

  it('are absent before the route of the mode shown', () => {
    expect(linesOf({ ...routedWith(WITH_STEPS), mode: 'car' })).toEqual([]);
  });

  it('are absent while the route is computed', () => {
    expect(linesOf({ kind: 'locating', mode: 'walk', trip: TRIP })).toEqual([]);
  });

  it('are absent when the directions are closed', () => {
    expect(linesOf({ kind: 'closed' })).toEqual([]);
  });
});
