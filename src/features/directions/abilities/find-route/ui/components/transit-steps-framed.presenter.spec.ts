import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import { stepWords } from './detail-words.presenter';
import { transitStepsOf } from './transit-steps.presenter';

const SQUARE = { longitude: 2.31, latitude: 48.83 };
const QUAY = { longitude: 2.32, latitude: 48.84 };
const NOON = new Date('2026-12-09T11:00:00Z');

const ROUTE: Itinerary = {
  departure: NOON,
  arrival: new Date(NOON.getTime() + 15 * 60_000),
  distance: 1800,
  legs: [
    { mode: 'walk', path: [SQUARE, QUAY], duration: 240, distance: 300 },
    {
      mode: 'transit',
      path: [QUAY, SQUARE],
      ride: {
        line: { kind: 'tram', name: '15', color: '2E7D32', textColor: 'FFFFFF' },
        from: 'Quai Haut',
        to: 'Place Basse',
        headsign: 'Val',
        departure: new Date(NOON.getTime() + 5 * 60_000),
        arrival: new Date(NOON.getTime() + 15 * 60_000),
        stops: []
      }
    }
  ]
};

const framedAt = (step?: number): Directions => ({
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['tram'],
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Place Basse', at: SQUARE } },
  mode: 'transit',
  routes: { transit: ROUTE },
  fastest: false,
  others: [],
  proposals: [{ rank: 0, route: ROUTE, departures: [ROUTE] }],
  detail: true,
  ...(step === undefined ? {} : { step })
});

const CLOCK = { locale: 'en-GB', timeZone: 'Europe/Paris' };

const legsOf = (directions: Directions): readonly unknown[] =>
  transitStepsOf(directions, stepWords, CLOCK).map((step) =>
    step.kind === 'walk' || step.kind === 'ride' ? [step.leg, step.framed] : step.kind
  );

describe('the steps of a trip that frame a leg', () => {
  it('are the walks and the rides, each with its leg', () => {
    expect(legsOf(framedAt())).toEqual([[0, false], [1, false], 'alight', 'arrival']);
  });

  it('mark the step framed', () => {
    expect(legsOf(framedAt(1))).toEqual([[0, false], [1, true], 'alight', 'arrival']);
  });

  it('mark the walk framed', () => {
    expect(legsOf(framedAt(0))).toEqual([[0, true], [1, false], 'alight', 'arrival']);
  });
});
