import { NEVER, type Observable, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Bike } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute } from './find-route';
import type { Itineraries, Itinerary } from './itinerary';
import type { Coordinates } from './trip';

type Timed = readonly [minutes: number, metres: number, later?: number];

type Timing = readonly [Timed, ...Timed[]];

type Choosing = {
  readonly ranks?: Observable<number>;
  readonly modes?: Observable<Mode>;
  readonly bikes?: Observable<Bike>;
  readonly silent?: Mode;
};

const HERE = { longitude: 2.35, latitude: 48.85 };
const LUNE = { longitude: 2.36, latitude: 48.86 };
const NOW = new Date('2026-12-07T14:00:00Z');
const MINUTE = 60_000;
const SLOWER_SECOND: Timing = [
  [18, 1500],
  [21, 1700]
];
const FASTER_SECOND: Timing = [
  [21, 1700],
  [18, 1500]
];
const FOUR: Timing = [
  [18, 1],
  [19, 2],
  [20, 3],
  [21, 4]
];

const routeOf = (mode: Mode, [minutes, metres, later = 0]: Timed, from: Coordinates, to: Coordinates): Itinerary => ({
  departure: new Date(NOW.getTime() + later * MINUTE),
  arrival: new Date(NOW.getTime() + (later + minutes) * MINUTE),
  distance: metres,
  legs: [{ mode, path: [from, to] }]
});

const planOf =
  ([first, ...others]: Timing) =>
  (from: Coordinates, to: Coordinates, mode: Mode): Observable<Itineraries> =>
    of([routeOf(mode, first, from, to), ...others.map((timed) => routeOf(mode, timed, from, to))]);

const seenOf = (
  timing: Timing,
  { ranks = NEVER, modes = NEVER, bikes = NEVER, silent }: Choosing = {}
): readonly Directions[] => {
  const seen: Directions[] = [];
  findRoute({
    locate: () => of({ kind: 'located', position: HERE }),
    plan: (from, to, mode) => (mode === silent ? NEVER : planOf(timing)(from, to, mode)),
    keptMode: () => of(undefined),
    keptBike: () => of(undefined),
    now: () => NOW
  })({
    trips: of({ trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: LUNE } }, mode: undefined }),
    ends: NEVER,
    swaps: NEVER,
    modes,
    bikes,
    names: NEVER,
    ranks,
    details: NEVER,
    departures: NEVER,
    steps: NEVER,
    lineKinds: NEVER,
    ...{ times: NEVER, stopRemovals: NEVER, retries: NEVER, guides: NEVER, passes: NEVER, deviations: NEVER, reroutes: NEVER }
  }).subscribe((one) => {
    seen.push(one);
  });
  return seen;
};

const lastOf = (timing: Timing, choosing: Choosing = {}): Directions | undefined => seenOf(timing, choosing).at(-1);

const chosenDistance = (directions: Directions | undefined, mode: Mode = 'walk'): number | undefined =>
  directions?.kind === 'routed' ? directions.routes[mode]?.distance : undefined;

const othersOf = (directions: Directions | undefined): readonly unknown[] =>
  directions?.kind === 'routed' ? directions.others.map(({ rank, route, compared }) => [rank, route.distance, compared]) : [];

const fastestOf = (directions: Directions | undefined): boolean | undefined =>
  directions?.kind === 'routed' ? directions.fastest : undefined;

describe('compare the routes of a mode', () => {
  it('chooses the fastest route first', () => {
    expect(chosenDistance(lastOf(FASTER_SECOND))).toBe(1500);
  });

  it('compares the other routes with the chosen one, fastest first', () => {
    expect(othersOf(lastOf([...FASTER_SECOND, [19, 1600]]))).toEqual([
      [1, 1600, { kind: 'slower', minutes: 1 }],
      [2, 1700, { kind: 'slower', minutes: 3 }]
    ]);
  });

  it('ranks the routes by how long they take, whenever they leave', () => {
    expect(
      chosenDistance(
        lastOf([
          [30, 1000],
          [25, 2000, 20]
        ])
      )
    ).toBe(2000);
  });

  it('shows two other routes at most', () => {
    expect(othersOf(lastOf(FOUR))).toHaveLength(2);
  });

  it('compares the minutes shown, then the length', () => {
    expect(
      othersOf(
        lastOf([
          [18, 1500],
          [18.4, 1800]
        ])
      )
    ).toEqual([[1, 1800, { kind: 'as long', longer: 300 }]]);
  });

  it('says the chosen route is the fastest', () => {
    expect(fastestOf(lastOf(SLOWER_SECOND))).toBe(true);
  });

  it('does not say a single route is the fastest', () => {
    expect(fastestOf(lastOf([[18, 1500]]))).toBe(false);
  });

  it('has no other route while the routes of the mode shown are on their way', () => {
    expect(othersOf(lastOf(SLOWER_SECOND, { silent: 'walk' }))).toEqual([]);
  });

  it('does not call a route on its way the fastest', () => {
    expect(fastestOf(lastOf(SLOWER_SECOND, { silent: 'walk' }))).toBe(false);
  });
});

describe('choose another route of a mode', () => {
  it('chooses the route asked', () => {
    expect(chosenDistance(lastOf(SLOWER_SECOND, { ranks: of(1) }))).toBe(1700);
  });

  it('compares the faster routes with the route chosen', () => {
    expect(othersOf(lastOf(SLOWER_SECOND, { ranks: of(1) }))).toEqual([[0, 1500, { kind: 'faster', minutes: 3 }]]);
  });

  it('chooses the fastest when the route asked is not shown', () => {
    expect(chosenDistance(lastOf(FOUR, { ranks: of(3) }))).toBe(1);
  });

  it('chooses the first of the fastest when the route asked is not shown', () => {
    expect(chosenDistance(lastOf([...FASTER_SECOND, [18, 1600]], { ranks: of(5) }))).toBe(1500);
  });

  it('says a route as fast as the others is the fastest', () => {
    expect(
      fastestOf(
        lastOf(
          [
            [18, 1500],
            [18, 1600]
          ],
          { ranks: of(1) }
        )
      )
    ).toBe(true);
  });

  it('does not say a slower route is the fastest', () => {
    expect(fastestOf(lastOf(SLOWER_SECOND, { ranks: of(1) }))).toBe(false);
  });

  it('does not say a route between a faster and a slower one is the fastest', () => {
    expect(fastestOf(lastOf(FOUR, { ranks: of(1) }))).toBe(false);
  });

  it('chooses only in the mode shown', () => {
    expect(chosenDistance(lastOf(SLOWER_SECOND, { ranks: of(1) }), 'bike')).toBe(1500);
  });

  it('comes back to the fastest in another mode', () => {
    const ranks = new Subject<number>();
    const modes = new Subject<Mode>();
    const seen = seenOf(SLOWER_SECOND, { ranks, modes });
    ranks.next(1);
    modes.next('bike');
    modes.next('walk');
    expect(chosenDistance(seen.at(-1))).toBe(1500);
  });
});
