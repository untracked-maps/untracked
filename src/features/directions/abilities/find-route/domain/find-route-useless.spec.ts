import { NEVER, type Observable, of, type Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute } from './find-route';
import type { Itinerary, Plan } from './itinerary';
import type { Coordinates, Trip } from './trip';

const NOW = new Date('2026-12-07T14:00:00Z');
const LATER = new Date('2026-12-07T15:00:00Z');
const MINUTE = 60_000;
const HOME: Coordinates = { longitude: 2.3499, latitude: 48.853 };
const LUNE: Coordinates = { longitude: 2.36, latitude: 48.86 };

const TO_LUNE: Trip = { from: { kind: 'point', name: 'Maison', at: HOME }, to: { kind: 'point', name: 'Lune', at: LUNE } };

const ARRIVING: Trip = { ...TO_LUNE, when: { kind: 'arrive', at: LATER } };

type Ride = { readonly leaves: number; readonly minutes: number; readonly line?: string };

const transitOf = (at: Date, { leaves, minutes, line }: Ride): Itinerary => {
  const departure = new Date(at.getTime() + leaves * MINUTE);
  const arrival = new Date(departure.getTime() + minutes * MINUTE);
  const ride = {
    line: { kind: 'subway' as const, name: line ?? '', color: '000000', textColor: 'FFFFFF' },
    ...{ from: 'Quai', to: 'Gare', headsign: 'Terminus', departure, arrival, stops: [] }
  };
  return {
    departure,
    arrival,
    distance: 1000,
    legs: [
      { mode: 'walk', path: [HOME, LUNE] },
      ...(line === undefined ? [] : [{ mode: 'transit' as const, path: [HOME, LUNE] as const, ride }])
    ]
  };
};

const walkOf = (at: Date, minutes: number, arriveBy: boolean): Itinerary => {
  const departure = new Date(at.getTime() - (arriveBy ? minutes * MINUTE : 0));
  return {
    departure,
    arrival: new Date(departure.getTime() + minutes * MINUTE),
    distance: 800,
    legs: [{ mode: 'walk', path: [HOME, LUNE] }]
  };
};

type Service = { readonly walk?: number; readonly rides: readonly [Ride, ...Ride[]] };

const planOf =
  ({ walk, rides: [first, ...others] }: Service): Plan =>
  (_from, _to, mode, { at, arriveBy }): Observable<readonly Itinerary[]> => {
    const answers: Readonly<Record<Mode, Observable<readonly Itinerary[]>>> = {
      walk: walk === undefined ? of([]) : of([walkOf(at, walk, arriveBy)]),
      bike: NEVER,
      transit: of([transitOf(at, first), ...others.map((ride) => transitOf(at, ride))]),
      car: NEVER
    };
    return answers[mode];
  };

const shownOf = (
  service: Service,
  {
    trip = TO_LUNE,
    departures = NEVER
  }: { readonly trip?: Trip; readonly departures?: Subject<number> | Observable<number> } = {}
): Directions => {
  const shown: Directions[] = [];
  findRoute({
    now: () => NOW,
    plan: planOf(service),
    keptMode: () => of('transit'),
    keptBike: () => of(undefined),
    locate: () => NEVER
  })({
    ...{ ranks: NEVER, details: departures === NEVER ? NEVER : of(0), departures, steps: NEVER, lineKinds: NEVER },
    ...{ trips: of({ trip, mode: undefined }), ends: NEVER, swaps: NEVER, modes: NEVER, bikes: NEVER, names: NEVER },
    ...{ times: NEVER, stopRemovals: NEVER, retries: NEVER, guides: NEVER, passes: NEVER, deviations: NEVER, reroutes: NEVER }
  }).subscribe((directions) => {
    shown.push(directions);
  });
  return shown.at(-1) ?? { kind: 'closed' };
};

describe('find a route by transit of no use', () => {
  it('says transit is of no use when walking arrives before its best proposal', () => {
    expect(shownOf({ walk: 6, rides: [{ leaves: 2, minutes: 7, line: '21' }] })).toMatchObject({
      unrouted: { transit: 'useless' }
    });
  });

  it('gives transit no route when it is of no use', () => {
    expect(shownOf({ walk: 6, rides: [{ leaves: 2, minutes: 7, line: '21' }] })).not.toHaveProperty('routes.transit');
  });

  it('shows no proposal when transit is of no use', () => {
    expect(shownOf({ walk: 6, rides: [{ leaves: 2, minutes: 7, line: '21' }] })).not.toHaveProperty('proposals');
  });

  it('says transit is of no use when walking arrives at the same time as its best proposal', () => {
    expect(shownOf({ walk: 9, rides: [{ leaves: 2, minutes: 7, line: '21' }] })).toMatchObject({
      unrouted: { transit: 'useless' }
    });
  });

  it('keeps the proposals when walking arrives after the best of them', () => {
    const shown = shownOf({
      walk: 9,
      rides: [
        { leaves: 3, minutes: 9, line: '21' },
        { leaves: 1, minutes: 7, line: '22' }
      ]
    });
    expect(shown).not.toHaveProperty('unrouted');
  });
});

describe('find a route by transit on foot only, or without walking', () => {
  it('says transit is of no use when its answer is on foot only', () => {
    expect(shownOf({ walk: 25, rides: [{ leaves: 0, minutes: 25 }] })).toMatchObject({ unrouted: { transit: 'useless' } });
  });

  it('keeps an answer on foot only that arrives before walking', () => {
    expect(shownOf({ walk: 25, rides: [{ leaves: 0, minutes: 24 }] })).toHaveProperty('routes.transit');
  });

  it('keeps the proposals without a route on foot', () => {
    expect(shownOf({ rides: [{ leaves: 2, minutes: 7, line: '21' }] })).toHaveProperty('proposals');
  });

  it('keeps the proposals when a later departure is taken', () => {
    const shown = shownOf(
      {
        walk: 30,
        rides: [
          { leaves: 1, minutes: 22, line: '21' },
          { leaves: 40, minutes: 22, line: '21' }
        ]
      },
      { departures: of(1) }
    );
    expect(shown).toHaveProperty('proposals');
  });
});

describe('find a route by transit of no use to arrive on time', () => {
  it('says transit is of no use when walking leaves as late as its best proposal to arrive on time', () => {
    expect(shownOf({ walk: 10, rides: [{ leaves: -10, minutes: 8, line: '21' }] }, { trip: ARRIVING })).toMatchObject({
      unrouted: { transit: 'useless' }
    });
  });

  it('keeps the proposals when walking leaves earlier than the best of them to arrive on time', () => {
    expect(shownOf({ walk: 10, rides: [{ leaves: -9, minutes: 8, line: '21' }] }, { trip: ARRIVING })).toHaveProperty(
      'proposals'
    );
  });
});
