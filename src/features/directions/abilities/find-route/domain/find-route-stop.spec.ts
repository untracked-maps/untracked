import { NEVER, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Directions, findRoute, type TripAsked } from './find-route';
import type { Itineraries, Itinerary, Plan, PlanQuery } from './itinerary';
import type { NamedPoint } from './named-points';
import type { Coordinates, Endpoint } from './trip';

const AT_HOME: Coordinates = { longitude: 2.3499, latitude: 48.853 };
const LUNE: Coordinates = { longitude: 2.36, latitude: 48.86 };
const GARE: Coordinates = { longitude: 2.3734, latitude: 48.8443 };
const NOTHING_CHOSEN = {
  ends: NEVER,
  swaps: NEVER,
  modes: NEVER,
  bikes: NEVER,
  ranks: NEVER,
  details: NEVER,
  departures: NEVER,
  steps: NEVER,
  lineKinds: NEVER,
  times: NEVER,
  retries: NEVER,
  guides: NEVER,
  passes: NEVER,
  deviations: NEVER,
  reroutes: NEVER
} as const;

const NOW = new Date('2026-12-07T14:00:00Z');
const LUNE_END: Endpoint = { kind: 'point', name: 'Lune', at: LUNE };
const GARE_END: Endpoint = { kind: 'point', name: 'Gare', at: GARE };

const routeOf = (start: Coordinates, end: Coordinates, { at, via }: PlanQuery): Itinerary =>
  via === undefined
    ? { departure: at, arrival: at, distance: 100, legs: [{ mode: 'walk', path: [start, end] }] }
    : {
        departure: at,
        arrival: at,
        distance: 200,
        legs: [
          { mode: 'walk', path: [start, via] },
          { mode: 'walk', path: [via, end] }
        ],
        stop: { at: via, after: 1, resumes: at }
      };

const answering =
  (queries: PlanQuery[]): Plan =>
  (start, end, mode, query): Observable<Itineraries> => {
    if (mode === 'walk') {
      queries.push(query);
    }
    return of([routeOf(start, end, query), { ...routeOf(start, end, query), distance: 1 }]);
  };

type Options = {
  readonly asked?: TripAsked;
  readonly plan?: Plan;
  readonly position?: Observable<{ kind: 'located'; position: Coordinates } | { kind: 'timeout' }>;
  readonly stopRemovals?: Observable<unknown>;
  readonly names?: Observable<NamedPoint>;
};

const viaGare: TripAsked = { trip: { from: { kind: 'position' }, via: GARE_END, to: LUNE_END }, mode: undefined };

const shownOf = ({
  asked = viaGare,
  plan = answering([]),
  position,
  stopRemovals = NEVER,
  names = NEVER
}: Options): Directions | undefined => {
  const seen: Directions[] = [];
  findRoute({
    locate: () => position ?? of({ kind: 'located', position: AT_HOME }),
    plan,
    keptMode: () => of(undefined),
    keptBike: () => of(undefined),
    now: () => NOW
  })({ trips: of(asked), ...NOTHING_CHOSEN, names, stopRemovals }).subscribe((one) => {
    seen.push(one);
  });
  return seen.at(-1);
};

const walkOf = (shown: Directions | undefined): Itinerary | undefined =>
  shown?.kind === 'routed' ? shown.routes.walk : undefined;

const queriesFor = (options: Options = {}): readonly PlanQuery[] => {
  const queries: PlanQuery[] = [];
  shownOf({ ...options, plan: answering(queries) });
  return queries;
};

describe('find a route through a stop', () => {
  it('asks the service for a route through the stop', () => {
    expect(queriesFor()).toEqual([{ at: NOW, arriveBy: false, via: GARE }]);
  });

  it('asks for a straight route without a stop', () => {
    expect(queriesFor({ stopRemovals: of(1) }).at(-1)).toEqual({ at: NOW, arriveBy: false });
  });

  it('shows where the route stops', () => {
    expect(walkOf(shownOf({}))?.stop?.at).toEqual(GARE);
  });

  it('keeps the first route only', () => {
    expect(walkOf(shownOf({}))?.distance).toBe(200);
  });

  it('offers no other route', () => {
    expect(shownOf({})).toMatchObject({ others: [], fastest: false });
  });

  it('offers the other routes again once the stop is removed', () => {
    expect(shownOf({ stopRemovals: of(1) })).toMatchObject({ others: [{ rank: 1 }] });
  });
});

describe('find a route through a stop at the position of the visitor', () => {
  const viaHome: TripAsked = { trip: { from: GARE_END, via: { kind: 'position' }, to: LUNE_END }, mode: undefined };

  it('stops at the position of the visitor', () => {
    expect(walkOf(shownOf({ asked: viaHome }))?.stop?.at).toEqual(AT_HOME);
  });

  it('says it is computing while the position is on its way', () => {
    expect(shownOf({ asked: viaHome, position: NEVER })?.kind).toBe('locating');
  });

  it('asks for the stop when the position is lost', () => {
    const shown = shownOf({ asked: viaHome, position: of({ kind: 'timeout' }) });
    expect(shown?.kind === 'start-needed' ? shown.field : undefined).toBe('via');
  });
});

describe('change the stop of a route', () => {
  it('goes straight once the stop is removed', () => {
    expect(walkOf(shownOf({ stopRemovals: of(1) }))?.legs.map(({ path }) => path)).toEqual([[AT_HOME, LUNE]]);
  });

  it('names the stop once its address arrives', () => {
    const shown = shownOf({ names: of({ name: '12 Rue de Tolbiac', at: GARE }) });
    expect(shown?.kind === 'closed' ? undefined : shown?.trip.via).toEqual({ ...GARE_END, name: '12 Rue de Tolbiac' });
  });

  it('adds no stop when it names a trip without one', () => {
    const asked: TripAsked = { trip: { from: { kind: 'position' }, to: LUNE_END }, mode: undefined };
    const shown = shownOf({ asked, names: of({ name: '12 Rue de Tolbiac', at: GARE }) });
    expect(shown?.kind === 'closed' ? undefined : shown?.trip).not.toHaveProperty('via');
  });
});
