import { NEVER, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Directions, findRoute } from './find-route';
import type { Alert, Itineraries, Itinerary } from './itinerary';
import { levelOf } from './traffic-alerts';

const HERE = { longitude: 2.35, latitude: 48.85 };
const LUNE = { longitude: 2.36, latitude: 48.86 };
const NOW = new Date('2026-12-07T14:00:00Z');
const MINUTE = 60_000;

const at = (minutes: number): Date => new Date(NOW.getTime() + minutes * MINUTE);

type Riding = { readonly line: string; readonly alerts?: readonly Alert[] };

const routeOf = (leaves: number, ridings: readonly Riding[]): Itinerary => ({
  departure: at(leaves),
  arrival: at(leaves + 20),
  distance: 1000,
  legs: [
    { mode: 'walk', path: [HERE, LUNE] },
    ...ridings.map(({ line, alerts }) => ({
      mode: 'transit' as const,
      path: [HERE, LUNE] as const,
      ride: {
        line: { kind: 'subway' as const, name: line, color: '000000', textColor: 'FFFFFF' },
        from: 'Quai',
        to: 'Gare',
        headsign: 'Terminus',
        departure: at(leaves),
        arrival: at(leaves + 20),
        stops: [],
        ...(alerts === undefined ? {} : { alerts })
      }
    }))
  ]
});

type Inputs = { readonly details?: Observable<number>; readonly departures?: Observable<number> };

const lastOf = (routes: Itineraries, { details = NEVER, departures = NEVER }: Inputs = {}): Directions | undefined => {
  const seen: Directions[] = [];
  findRoute({
    keptBike: () => of(undefined),
    keptMode: () => of('transit'),
    locate: () => of({ kind: 'located', position: HERE }),
    now: () => NOW,
    plan: (_from, _to, mode) => (mode === 'walk' ? NEVER : of(routes))
  })({
    bikes: NEVER,
    departures,
    details,
    ends: NEVER,
    lineKinds: NEVER,
    modes: NEVER,
    names: NEVER,
    ranks: NEVER,
    steps: NEVER,
    stopRemovals: NEVER,
    retries: NEVER,
    ...{ guides: NEVER, passes: NEVER, deviations: NEVER, reroutes: NEVER },
    swaps: NEVER,
    times: NEVER,
    trips: of({ trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: LUNE } }, mode: undefined })
  }).subscribe((one) => {
    seen.push(one);
  });
  return seen.at(-1);
};

const ALL_DAY = { start: at(-60), end: at(120) };

const DELAYS: Alert = { effect: 'SIGNIFICANT_DELAYS', cause: 'TECHNICAL_PROBLEM', ...ALL_DAY };
const CLOSED: Alert = { effect: 'NO_SERVICE', cause: 'CONSTRUCTION', stop: 'Square Aubépine', ...ALL_DAY };
const SHUT: Alert = { effect: 'NO_SERVICE', cause: 'MAINTENANCE', ...ALL_DAY };
const ENDING: Alert = { effect: 'NO_SERVICE', cause: 'MAINTENANCE', end: at(30) };
const LIFT: Alert = { effect: 'ACCESSIBILITY_ISSUE', cause: 'TECHNICAL_PROBLEM', stop: 'Quai', ...ALL_DAY };

const warningOf = (directions: Directions | undefined): string => {
  const warning = directions?.kind === 'routed' ? directions.proposals?.[0]?.warning : undefined;
  return warning === undefined ? '' : [warning.line.name, warning.level, warning.stop ?? ''].join(' ').trim();
};

const toldOf = (directions: Directions | undefined): readonly string[] | undefined => {
  const ride = directions?.kind === 'routed' ? directions.routes.transit?.legs[1]?.ride : undefined;
  return ride?.alerts?.map((alert) => `${levelOf(alert)} ${alert.cause}`);
};

const alone = (alerts: readonly Alert[]): Itineraries => [routeOf(1, [{ line: '22', alerts }])];

describe('the traffic alerts of a transit proposal', () => {
  it('warn of the gravest alert of its lines', () => {
    expect(
      warningOf(
        lastOf([
          routeOf(1, [
            { line: '21', alerts: [DELAYS] },
            { line: '22', alerts: [SHUT] }
          ])
        ])
      )
    ).toBe('22 interrupted');
  });

  it('warn of a stop not served ahead of a disruption', () => {
    expect(
      warningOf(
        lastOf([
          routeOf(1, [
            { line: '21', alerts: [DELAYS] },
            { line: '22', alerts: [CLOSED] }
          ])
        ])
      )
    ).toBe('22 not-served Square Aubépine');
  });

  it('warn of a disruption at a stop without the stop', () => {
    expect(warningOf(lastOf(alone([{ ...DELAYS, stop: 'Quai' }])))).toBe('22 disrupted');
  });

  it('give no warning without an alert', () => {
    expect(warningOf(lastOf([routeOf(1, [{ line: '22' }])]))).toBe('');
  });

  it('give no warning for an alert on accessibility', () => {
    expect(warningOf(lastOf(alone([LIFT])))).toBe('');
  });
});

describe('the traffic alerts told on a ride', () => {
  it('come by gravity', () => {
    expect(toldOf(lastOf(alone([DELAYS, CLOSED, SHUT, LIFT])))).toEqual([
      'interrupted MAINTENANCE',
      'not-served CONSTRUCTION',
      'disrupted TECHNICAL_PROBLEM',
      'accessibility TECHNICAL_PROBLEM'
    ]);
  });

  it('leave a ride without alerts as it is', () => {
    expect(toldOf(lastOf([routeOf(1, [{ line: '22' }])]))).toBeUndefined();
  });

  it('count only while they are active during the ride', () => {
    expect(
      toldOf(
        lastOf(
          alone([
            { ...DELAYS, start: at(-60), end: at(0) },
            { ...SHUT, start: at(22), end: at(60) },
            { effect: 'REDUCED_SERVICE', cause: 'STRIKE', start: at(21) },
            { effect: 'DETOUR', cause: 'WEATHER', end: at(1) }
          ])
        )
      )
    ).toEqual(['disrupted STRIKE', 'disrupted WEATHER']);
  });

  it('tell accessibility only where the visitor boards or gets off', () => {
    expect(
      toldOf(
        lastOf(
          alone([
            LIFT,
            { ...LIFT, cause: 'MAINTENANCE', stop: 'Square Aubépine' },
            { ...LIFT, cause: 'CONSTRUCTION', stop: 'Gare' },
            { effect: 'ACCESSIBILITY_ISSUE', cause: 'ACCIDENT', ...ALL_DAY }
          ])
        )
      )
    ).toEqual(['accessibility TECHNICAL_PROBLEM', 'accessibility CONSTRUCTION']);
  });

  it('do not tell an alert without effect or of an added service', () => {
    expect(
      toldOf(
        lastOf(
          alone([
            { effect: 'NO_EFFECT', cause: 'OTHER_CAUSE' },
            { effect: 'ADDITIONAL_SERVICE', cause: 'HOLIDAY' }
          ])
        )
      )
    ).toEqual([]);
  });

  it('warn of the departure taken', () => {
    expect(
      warningOf(
        lastOf([routeOf(1, [{ line: '22', alerts: [ENDING] }]), routeOf(40, [{ line: '22', alerts: [ENDING] }])], {
          details: of(0),
          departures: of(1)
        })
      )
    ).toBe('');
  });
});
