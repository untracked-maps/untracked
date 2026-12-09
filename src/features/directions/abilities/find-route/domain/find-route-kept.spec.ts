import { BehaviorSubject, from, NEVER, type Observable, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute, type TripAsked } from './find-route';
import type { Itineraries, PlanQuery } from './itinerary';

type Kept = {
  readonly keptMode?: () => Observable<Mode | undefined>;
};

type Chosen = {
  readonly trips?: Observable<TripAsked | undefined>;
  readonly modes?: Observable<Mode>;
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
    now: () => TODAY
  })({
    trips: chosen.trips ?? of(TO_MOON),
    ends: NEVER,
    swaps: NEVER,
    modes: chosen.modes ?? NEVER,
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
