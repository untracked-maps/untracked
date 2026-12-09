import { BehaviorSubject, from, NEVER, type Observable, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Bike } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute, type TripAsked } from './find-route';
import type { Itineraries, PlanQuery } from './itinerary';

type Kept = {
  readonly keptMode?: () => Observable<Mode | undefined>;
  readonly keptBike?: () => Observable<Bike | undefined>;
};

type Chosen = {
  readonly trips?: Observable<TripAsked | undefined>;
  readonly modes?: Observable<Mode>;
  readonly bikes?: Observable<Bike>;
  readonly ranks?: Observable<number>;
};

type Asked = { readonly mode: Mode; readonly query: PlanQuery };

type Watched = { readonly asked: readonly Asked[]; readonly seen: readonly Directions[] };

const START = { longitude: 2.35, latitude: 48.85 };
const MOON = { longitude: 2.36, latitude: 48.86 };
const TO_MOON: TripAsked = {
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: MOON } },
  mode: undefined
};
const TODAY = new Date('2026-12-09T10:00:00Z');
const MINUTES = 60_000;

const twoRoutes = (mode: Mode, { at }: PlanQuery): Itineraries => [
  { departure: at, arrival: new Date(at.getTime() + 9 * MINUTES), distance: 2000, legs: [{ mode, path: [START, MOON] }] },
  { departure: at, arrival: new Date(at.getTime() + 12 * MINUTES), distance: 2400, legs: [{ mode, path: [MOON, START] }] }
];

const watched = (kept: Kept = {}, chosen: Chosen = {}): Watched => {
  const asked: Asked[] = [];
  const seen: Directions[] = [];
  findRoute({
    locate: () => of({ kind: 'located', position: START }),
    plan: (_from, _to, mode, query) => {
      asked.push({ mode, query });
      return of(twoRoutes(mode, query));
    },
    keptMode: kept.keptMode ?? (() => of(undefined)),
    keptBike: kept.keptBike ?? (() => of(undefined)),
    now: () => TODAY
  })({
    trips: chosen.trips ?? of(TO_MOON),
    ends: NEVER,
    swaps: NEVER,
    modes: chosen.modes ?? NEVER,
    bikes: chosen.bikes ?? NEVER,
    names: NEVER,
    ranks: chosen.ranks ?? NEVER,
    times: NEVER,
    stopRemovals: NEVER
  }).subscribe((one) => {
    seen.push(one);
  });
  return { asked, seen };
};

const lastShown = (kept?: Kept, chosen?: Chosen): Directions | undefined => watched(kept, chosen).seen.at(-1);

const bikeQueries = (kept?: Kept, chosen?: Chosen): readonly PlanQuery[] =>
  watched(kept, chosen)
    .asked.filter(({ mode }) => mode === 'bike')
    .map(({ query }) => query);

describe('find a route in the mode chosen', () => {
  it('shows walking first', () => {
    expect(lastShown()).toMatchObject({ mode: 'walk' });
  });

  it('shows the mode kept', () => {
    expect(lastShown({ keptMode: () => of('bike') })).toMatchObject({ mode: 'bike' });
  });

  it('shows the first mode kept', () => {
    expect(lastShown({ keptMode: () => from<Mode[]>(['bike', 'car']) })).toMatchObject({ mode: 'bike' });
  });

  it('shows the mode chosen', () => {
    expect(lastShown({}, { modes: of('transit') })).toMatchObject({ mode: 'transit' });
  });

  it('keeps the mode chosen for the next trip', () => {
    const trips = new BehaviorSubject<TripAsked | undefined>(TO_MOON);
    const modes = new Subject<Mode>();
    const { seen } = watched({}, { trips, modes });
    modes.next('car');
    trips.next(undefined);
    trips.next(TO_MOON);
    expect(seen.at(-1)).toMatchObject({ mode: 'car' });
  });
});

describe('find a route by the type of bike chosen', () => {
  it('rides a regular bike first', () => {
    expect(lastShown()).toMatchObject({ bike: 'regular' });
  });

  it('rides the bike kept', () => {
    expect(lastShown({ keptBike: () => of('electric') })).toMatchObject({ bike: 'electric' });
  });

  it('rides the first bike kept', () => {
    expect(lastShown({ keptBike: () => from<Bike[]>(['electric', 'regular']) })).toMatchObject({ bike: 'electric' });
  });

  it('rides the bike chosen', () => {
    expect(lastShown({}, { bikes: of('electric') })).toMatchObject({ bike: 'electric' });
  });

  it('asks a regular bike at the speed of the service', () => {
    expect(bikeQueries()[0]?.cyclingSpeed).toBeUndefined();
  });

  it('asks an electric bike at 22 km/h', () => {
    expect(bikeQueries({ keptBike: () => of('electric') })[0]?.cyclingSpeed).toBeCloseTo(22 / 3.6);
  });

  it('asks the other modes at their own speed', () => {
    const { asked } = watched({ keptBike: () => of('electric') });
    expect(asked.filter(({ query }) => query.cyclingSpeed !== undefined).map(({ mode }) => mode)).toEqual(['bike']);
  });

  it('asks the bike route alone again for another bike', () => {
    const bikes = new Subject<Bike>();
    const { asked } = watched({}, { bikes });
    bikes.next('electric');
    expect(asked.map(({ mode }) => mode)).toEqual(['walk', 'bike', 'transit', 'car', 'bike']);
  });

  it('keeps the bike chosen for the next trip', () => {
    const trips = new BehaviorSubject<TripAsked | undefined>(TO_MOON);
    const bikes = new Subject<Bike>();
    const { seen } = watched({}, { trips, bikes });
    bikes.next('electric');
    trips.next(undefined);
    trips.next(TO_MOON);
    expect(seen.at(-1)).toMatchObject({ bike: 'electric' });
  });

  it('comes back to the fastest route for another bike', () => {
    const bikes = new Subject<Bike>();
    const ranks = new Subject<number>();
    const { seen } = watched({ keptMode: () => of('bike') }, { bikes, ranks });
    ranks.next(1);
    bikes.next('electric');
    const shown = seen.at(-1);
    expect(shown?.kind === 'routed' ? shown.routes.bike?.distance : undefined).toBe(2000);
  });
});

describe('find a route on a Vélib’', () => {
  it('asks a Vélib’ as a shared bike', () => {
    expect(bikeQueries({ keptBike: () => of('shared') })[0]).toMatchObject({ rental: true });
  });

  it('asks the visitor’s own bike without a shared bike', () => {
    expect(bikeQueries({ keptBike: () => of('electric') })[0]?.rental).toBeUndefined();
  });

  it('keeps a single route for a Vélib’', () => {
    expect(lastShown({ keptMode: () => of('bike'), keptBike: () => of('shared') })).toMatchObject({ others: [] });
  });
});
