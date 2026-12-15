import { NEVER, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute } from './find-route';
import type { Itineraries, Itinerary, Leg, LineKind } from './itinerary';

const HERE = { longitude: 2.35, latitude: 48.85 };
const LUNE = { longitude: 2.36, latitude: 48.86 };
const NOW = new Date('2026-12-07T14:00:00Z');
const MINUTE = 60_000;

const KINDS: ReadonlyMap<string, LineKind> = new Map([
  ['M', 'subway'],
  ['T', 'tram'],
  ['Bus', 'bus']
]);

const rideOn = (line: string, departure: Date): Leg => {
  const [kind = '', name = ''] = line.split(':');
  return {
    mode: 'transit',
    path: [HERE, LUNE],
    ride: {
      line: { kind: KINDS.get(kind) ?? 'rail', name, color: '000000', textColor: 'FFFFFF' },
      from: 'Quai',
      to: 'Gare',
      headsign: 'Terminus',
      departure,
      arrival: departure,
      stops: []
    }
  };
};

const routeOf = (row: string): Itinerary => {
  const [later = '', minutes = '', ...lines] = row.split(' ');
  const departure = new Date(NOW.getTime() + Number(later) * MINUTE);
  return {
    departure,
    arrival: new Date(departure.getTime() + Number(minutes) * MINUTE),
    distance: 1000,
    legs: [{ mode: 'walk', path: [HERE, LUNE] }, ...lines.map((line) => rideOn(line, departure))]
  };
};

const lastOf = (
  [first, ...others]: readonly [string, ...string[]],
  { mode = 'transit', ranks = NEVER }: { readonly mode?: Mode; readonly ranks?: Observable<number> } = {}
): Directions | undefined => {
  const seen: Directions[] = [];
  const routes: Itineraries = [routeOf(first), ...others.map(routeOf)];
  findRoute({
    now: () => NOW,
    plan: (_from, _to, asked) => (asked === 'walk' ? NEVER : of(routes)),
    keptMode: () => of(mode),
    keptBike: () => of(undefined),
    locate: () => of({ kind: 'located', position: HERE })
  })({
    ranks,
    details: NEVER,
    departures: NEVER,
    steps: NEVER,
    lineKinds: NEVER,
    trips: of({ trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: LUNE } }, mode: undefined }),
    ends: NEVER,
    swaps: NEVER,
    modes: NEVER,
    bikes: NEVER,
    names: NEVER,
    times: NEVER,
    stopRemovals: NEVER,
    retries: NEVER,
    guides: NEVER,
    passes: NEVER,
    deviations: NEVER,
    reroutes: NEVER
  }).subscribe((one) => {
    seen.push(one);
  });
  return seen.at(-1);
};

const leavingOf = (directions: Directions | undefined): readonly (readonly number[])[] =>
  directions?.kind === 'routed'
    ? (directions.proposals ?? []).map(({ departures }) =>
        departures.map(({ departure }) => (departure.getTime() - NOW.getTime()) / MINUTE)
      )
    : [];

const transitMinutes = (directions: Directions | undefined): number | undefined => {
  const route = directions?.kind === 'routed' ? directions.routes.transit : undefined;
  return route === undefined ? undefined : (route.arrival.getTime() - route.departure.getTime()) / MINUTE;
};

describe('proposals by transit', () => {
  it('makes one proposal of the routes on the same lines, with their departures', () => {
    expect(leavingOf(lastOf(['1 22 M:21', '3 25 Bus:990', '4 22 M:21']))).toStrictEqual([[1, 4], [3]]);
  });

  it('keeps the next three departures of a proposal', () => {
    expect(leavingOf(lastOf(['1 22 M:21', '4 22 M:21', '7 22 M:21', '10 22 M:21']))).toStrictEqual([[1, 4, 7]]);
  });

  it('tells apart lines of the same name and another kind', () => {
    expect(leavingOf(lastOf(['1 22 M:21', '2 22 T:21']))).toStrictEqual([[1], [2]]);
  });

  it('tells apart lines of the same kind and another name', () => {
    expect(leavingOf(lastOf(['1 22 M:21', '2 22 M:22']))).toStrictEqual([[1], [2]]);
  });

  it('tells apart routes whose second lines differ', () => {
    expect(leavingOf(lastOf(['1 22 M:21 M:22', '2 22 M:21 M:23']))).toStrictEqual([[1], [2]]);
  });

  it('tells apart a route that takes one more line', () => {
    expect(leavingOf(lastOf(['1 22 M:21', '2 17 M:21 M:22']))).toStrictEqual([[1], [2]]);
  });

  it('proposes no route on foot only', () => {
    expect(leavingOf(lastOf(['0 30', '3 25 Bus:990']))).toStrictEqual([[3]]);
  });

  it('makes four proposals at most', () => {
    expect(leavingOf(lastOf(['1 22 M:21', '2 22 M:22', '3 22 M:23', '4 22 T:21', '5 22 Bus:990']))).toStrictEqual([
      [1],
      [2],
      [3],
      [4]
    ]);
  });
});

describe('the route by transit', () => {
  it('is the first proposal', () => {
    expect(transitMinutes(lastOf(['1 22 M:21', '3 25 Bus:990']))).toBe(22);
  });

  it('is the proposal the visitor chooses', () => {
    expect(transitMinutes(lastOf(['1 22 M:21', '3 25 Bus:990'], { ranks: of(1) }))).toBe(25);
  });

  it('is the first proposal when the rank chosen is unknown', () => {
    expect(transitMinutes(lastOf(['1 22 M:21', '3 25 Bus:990'], { ranks: of(7) }))).toBe(22);
  });

  it('is the first route when every route by transit is on foot', () => {
    expect(transitMinutes(lastOf(['0 30', '0 35']))).toBe(30);
  });

  it('has no proposal when every route by transit is on foot', () => {
    expect(lastOf(['0 30'])).not.toHaveProperty('proposals');
  });

  it('has no proposal while another mode is shown', () => {
    expect(lastOf(['1 22 M:21'], { mode: 'walk' })).not.toHaveProperty('proposals');
  });

  it('has no other route', () => {
    expect(lastOf(['1 22 M:21', '3 25 Bus:990'])).toHaveProperty('others', []);
  });

  it('is never called the fastest', () => {
    expect(lastOf(['1 22 M:21', '3 15 Bus:990'])).toHaveProperty('fastest', false);
  });
});
