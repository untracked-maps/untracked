import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, LineKind, Ride } from '../../domain/itinerary';
import { LINE_KINDS } from '../../domain/line-kinds';
import { guidanceViewOf } from './guidance.presenter';
import { guidanceWords } from './guidance-words.presenter';

const QUAI = { longitude: 2.33, latitude: 48.84 };
const LUNE = { longitude: 2.34, latitude: 48.84 };
const DEPARTURE = new Date('2026-12-16T13:05:00Z');
const ARRIVAL = new Date('2026-12-16T14:19:00Z');
const MINUTE = 60_000;

const rideBy = (kind: LineKind): Ride => ({
  line: { kind, name: '22', color: 'FFCD00', textColor: '000000' },
  ...{ from: 'Rennes', to: 'Vavin', headsign: 'Porte Sud', departure: DEPARTURE, arrival: ARRIVAL, stops: [] }
});

const routeOf = (minutes: number, kind: LineKind = 'subway'): Itinerary => ({
  departure: DEPARTURE,
  arrival: new Date(DEPARTURE.getTime() + minutes * MINUTE),
  distance: 1100,
  legs: [{ mode: 'transit', path: [QUAI, LUNE], ride: rideBy(kind) }]
});

const guidedAlong = (route: Itinerary): Directions => ({
  ...{ kind: 'routed', mode: 'transit', bike: 'regular', lineKinds: LINE_KINDS, fastest: false, others: [] },
  routes: { transit: route },
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: LUNE } },
  guidance: { kind: 'guided', route, arrival: ARRIVAL, current: 0, arrived: false, leavable: false }
});

const viewOf = (route: Itinerary): ReturnType<typeof guidanceViewOf> =>
  guidanceViewOf(guidedAlong(route), guidanceWords, { locale: 'en-GB', timeZone: 'UTC' });

describe('the bar of the guidance', () => {
  it('tells when the visitor arrives', () => {
    expect(viewOf(routeOf(14))?.arrival).toBe('14:19');
  });

  it('tells how long the route takes, apart from its unit', () => {
    expect(viewOf(routeOf(14))?.duration).toEqual({ value: '14', unit: 'min' });
  });

  it('tells how long the route is, apart from its unit', () => {
    expect(viewOf(routeOf(14))?.distance).toEqual({ value: '1.1', unit: 'km' });
  });
});

describe('the badge of the line to board', () => {
  it('is round for a metro line', () => {
    expect(viewOf(routeOf(14))?.panel.round).toBe(true);
  });

  it('is square for a bus', () => {
    expect(viewOf(routeOf(14, 'bus'))?.panel.round).toBe(false);
  });
});

describe('the boarding among the steps', () => {
  it('tells where and when the line leaves', () => {
    expect(viewOf(routeOf(14))?.steps[0]?.detail).toBe(guidanceWords.legs.boardAt('Rennes', '13:05'));
  });
});
