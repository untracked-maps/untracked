import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import { stepWords } from './detail-words.presenter';
import { transitStepsOf } from './transit-steps.presenter';

const HOME = { longitude: 2.33, latitude: 48.85 };
const QUAY = { longitude: 2.32, latitude: 48.84 };
const SQUARE = { longitude: 2.31, latitude: 48.83 };
const NINE = new Date('2026-12-14T08:00:00Z');

const ROUTE: Itinerary = {
  departure: NINE,
  arrival: new Date(NINE.getTime() + 20 * 60_000),
  distance: 2400,
  legs: [
    { mode: 'walk', path: [HOME, QUAY], duration: 240, distance: 300 },
    {
      mode: 'transit',
      path: [QUAY, SQUARE],
      ride: {
        stops: [],
        line: { kind: 'rail', name: 'G', color: 'A1124A', textColor: 'FFFFFF' },
        headsign: 'Rives Basses',
        from: 'Jardin des Cerisiers',
        to: 'Mail des Cormiers',
        arrival: new Date(NINE.getTime() + 16 * 60_000),
        departure: new Date(NINE.getTime() + 4 * 60_000),
        entrance: { code: '2' },
        exit: { code: '3', name: 'Mail des Sorbiers' },
        board: { car: 1, cars: 5 }
      }
    },
    { mode: 'walk', path: [SQUARE, SQUARE], duration: 240, distance: 300 }
  ]
};

const DIRECTIONS: Directions = {
  detail: true,
  proposals: [{ rank: 0, route: ROUTE, departures: [ROUTE] }],
  others: [],
  fastest: false,
  routes: { transit: ROUTE },
  mode: 'transit',
  trip: { to: { kind: 'point', name: 'Lune', at: SQUARE }, from: { kind: 'position' } },
  lineKinds: ['rail'],
  bike: 'regular',
  kind: 'routed'
};

const STEPS = transitStepsOf(DIRECTIONS, stepWords, { locale: 'en-GB', timeZone: 'Europe/Paris' });

const adviceOf = (kind: string): readonly string[] =>
  STEPS.flatMap((step) => (step.kind === kind && 'advice' in step ? [step.advice] : []));

describe('the stations in the steps of a trip', () => {
  it('give the best entrance on the walk to the station, and nothing on the walk to the end', () => {
    expect(adviceOf('walk')).toEqual([stepWords.stations.entrance('2'), '']);
  });

  it('give the best exit when getting off', () => {
    expect(adviceOf('alight')).toEqual([stepWords.stations.exitNamed('3', 'Mail des Sorbiers')]);
  });

  it('give the car where to board on the ride', () => {
    expect(STEPS.flatMap((step) => (step.kind === 'ride' ? [step.boarding?.car] : []))).toEqual([1]);
  });
});
