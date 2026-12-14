import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Alert, Itinerary } from '../../domain/itinerary';
import { stepWords } from './detail-words.presenter';
import { transitStepsOf } from './transit-steps.presenter';

const QUAY = { longitude: 2.32, latitude: 48.84 };
const SQUARE = { longitude: 2.31, latitude: 48.83 };
const TEN = new Date('2026-12-14T09:00:00Z');

const SLOW: Alert = { effect: 'SIGNIFICANT_DELAYS', cause: 'TECHNICAL_PROBLEM' };

const routeWith = (alerts: readonly Alert[]): Itinerary => ({
  departure: TEN,
  arrival: new Date(TEN.getTime() + 10 * 60_000),
  distance: 1800,
  legs: [
    {
      mode: 'transit',
      path: [QUAY, SQUARE],
      ride: {
        line: { kind: 'subway', name: '22', color: '00796B', textColor: 'FFFFFF' },
        from: 'Quai Haut',
        to: 'Place Basse',
        headsign: 'Plaine Haute',
        departure: TEN,
        arrival: new Date(TEN.getTime() + 10 * 60_000),
        stops: [
          { name: 'Square Fleuri', arrival: new Date(TEN.getTime() + 3 * 60_000) },
          { name: 'Rue Close', arrival: new Date(TEN.getTime() + 6 * 60_000) }
        ],
        alerts
      }
    }
  ]
});

const rideOf = (alerts: readonly Alert[]): ReturnType<typeof transitStepsOf>[number] | undefined => {
  const route = routeWith(alerts);
  const directions: Directions = {
    kind: 'routed',
    bike: 'regular',
    lineKinds: ['subway'],
    trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Place Basse', at: SQUARE } },
    mode: 'transit',
    routes: { transit: route },
    fastest: false,
    others: [],
    proposals: [{ rank: 0, route, departures: [route] }],
    detail: true
  };
  return transitStepsOf(directions, stepWords, { locale: 'en-GB', timeZone: 'Europe/Paris' }).find(
    ({ kind }) => kind === 'ride'
  );
};

describe('the traffic alerts in the steps of a trip', () => {
  it('mark the stop the ride does not serve', () => {
    const ride = rideOf([{ effect: 'NO_SERVICE', cause: 'CONSTRUCTION', stop: 'Rue Close' }]);
    expect(ride?.kind === 'ride' ? ride.passed.map(({ closed }) => closed) : []).toEqual(['', stepWords.closed()]);
  });

  it('fold the alerts after the second', () => {
    const ride = rideOf([SLOW, SLOW, SLOW]);
    expect(ride?.kind === 'ride' ? ride.more : '').toBe(stepWords.alerts.more(1));
  });

  it('fold nothing when two alerts are told', () => {
    const ride = rideOf([SLOW, SLOW]);
    expect(ride?.kind === 'ride' ? ride.more : undefined).toBe('');
  });
});
