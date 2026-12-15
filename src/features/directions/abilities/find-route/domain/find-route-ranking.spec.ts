import { from, NEVER, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Directions, findRoute } from './find-route';
import type { Itinerary, LineKind, PlanQuery } from './itinerary';
import type { Trip } from './trip';

const START = { longitude: 2.35, latitude: 48.85 };
const END = { longitude: 2.36, latitude: 48.86 };
const AT = new Date('2026-12-07T14:00:00Z');
const MINUTE = 60_000;
const LATER = new Date(AT.getTime() + 120 * MINUTE);

const KIND_OF: Readonly<Record<string, LineKind>> = { m: 'subway', r: 'rail', t: 'tram', b: 'bus' };

type Row = readonly [leaves: number, takes: number, lines: string];

const itineraryOf = ([leaves, takes, lines]: Row): Itinerary => {
  const departure = new Date(AT.getTime() + leaves * MINUTE);
  const rides = lines.split(' ').map((line) => ({
    mode: 'transit' as const,
    path: [START, END] as const,
    ride: {
      line: { kind: KIND_OF[line.charAt(0)] ?? 'bus', name: line.slice(1), color: 'FFFFFF', textColor: '000000' },
      from: 'Arrêt',
      to: 'Fin',
      headsign: 'Fin',
      departure,
      arrival: departure,
      stops: []
    }
  }));
  return {
    departure,
    arrival: new Date(departure.getTime() + takes * MINUTE),
    distance: 900,
    legs: [{ mode: 'walk', path: [START, END] }, ...rides]
  };
};

const QUIET = { ends: NEVER, swaps: NEVER, modes: NEVER, bikes: NEVER, names: NEVER, times: NEVER, retries: NEVER };

const STILL = { deviations: NEVER, reroutes: NEVER };

type Choices = { readonly arriving?: boolean; readonly kinds?: Observable<LineKind>; readonly asked?: PlanQuery[] };

const shownBy = (
  [first, ...others]: readonly [Row, ...Row[]],
  { arriving = false, kinds = NEVER, asked = [] }: Choices = {}
): Directions => {
  const trip: Trip = { from: { kind: 'point', name: 'Ici', at: START }, to: { kind: 'point', name: 'Là', at: END } };
  const shown: Directions[] = [];
  findRoute({
    keptBike: () => of(undefined),
    keptMode: () => of(undefined),
    locate: () => NEVER,
    now: () => AT,
    plan: (_from, _to, mode, query) => {
      asked.push(query);
      return mode === 'walk' ? NEVER : of([itineraryOf(first), ...others.map(itineraryOf)]);
    }
  })({
    ...QUIET,
    ...{ stopRemovals: NEVER, ranks: NEVER, details: NEVER, departures: NEVER, steps: NEVER, guides: NEVER, passes: NEVER },
    ...STILL,
    lineKinds: kinds,
    trips: of({ trip: arriving === true ? { ...trip, when: { kind: 'arrive', at: LATER } } : trip, mode: 'transit' })
  }).subscribe((directions) => {
    shown.push(directions);
  });
  return shown.at(-1) ?? { kind: 'closed' };
};

const linesShown = (directions: Directions): readonly string[] =>
  directions.kind === 'routed'
    ? (directions.proposals ?? []).map(({ route, label = '' }) =>
        [...route.legs.flatMap(({ ride }) => (ride === undefined ? [] : [ride.line.name])), label].join(' ').trim()
      )
    : [];

const kindsShown = (directions: Directions): readonly LineKind[] => (directions.kind === 'routed' ? directions.lineKinds : []);

describe('the order of the proposals by transit', () => {
  it('puts first a transfer that saves five minutes, then the simplest, then the earliest', () => {
    expect(
      linesShown(
        shownBy([
          [0, 18, 'm21 m22'],
          [0, 23, 'm21'],
          [0, 27, 'b990'],
          [0, 24, 't3'],
          [0, 25, 'm21 b990']
        ])
      )
    ).toEqual(['21 22 earliest', '21 simplest', '3', '990']);
  });

  it('puts first the earliest of two proposals of the same cost', () => {
    expect(
      linesShown(
        shownBy([
          [0, 25, 'm21'],
          [0, 20, 'm21 m22']
        ])
      )
    ).toEqual(['21 22 earliest', '21 simplest']);
  });

  it('puts first the earliest of two proposals of the same cost whatever their order', () => {
    expect(
      linesShown(
        shownBy([
          [0, 20, 'm21 m22'],
          [0, 25, 'm21']
        ])
      )
    ).toEqual(['21 22 earliest', '21 simplest']);
  });

  it('puts first the latest departure when arriving at a time', () => {
    expect(
      linesShown(
        shownBy(
          [
            [-30, 28, 'm21'],
            [-25, 23, 'm21 m22'],
            [-40, 38, 'b990']
          ],
          { arriving: true }
        )
      )
    ).toEqual(['21 22 fastest', '21 simplest', '990']);
  });

  it('leaves out a route that takes the same line again', () => {
    expect(
      linesShown(
        shownBy([
          [0, 20, 'm21 m22 m21'],
          [0, 25, 'b990']
        ])
      )
    ).toEqual(['990']);
  });

  it('keeps a route that takes the same line again when it is alone', () => {
    expect(linesShown(shownBy([[0, 20, 'm21 m22 m21']]))).toEqual(['21 22 21']);
  });
});

describe('the labels of the proposals by transit', () => {
  it('label nothing when every proposal arrives the same minute without transfer', () => {
    expect(
      linesShown(
        shownBy([
          [0, 23, 'm21'],
          [0, 23, 'b990']
        ])
      )
    ).toEqual(['21', '990']);
  });

  it('give one label only to the earliest proposal when it is also the simplest', () => {
    expect(
      linesShown(
        shownBy([
          [0, 20, 'm21'],
          [0, 25, 'm21 m22']
        ])
      )
    ).toEqual(['21 earliest', '21 22']);
  });
});

describe('the transit modes chosen', () => {
  it('are every mode at first', () => {
    expect(kindsShown(shownBy([[0, 23, 'm21']]))).toEqual(['subway', 'rail', 'tram', 'bus']);
  });

  it('lose the mode the visitor removes', () => {
    expect(kindsShown(shownBy([[0, 23, 'm21']], { kinds: of('bus') }))).toEqual(['subway', 'rail', 'tram']);
  });

  it('keep the last mode', () => {
    expect(kindsShown(shownBy([[0, 23, 'm21']], { kinds: from(['subway', 'rail', 'tram', 'bus'] as const) }))).toEqual(['bus']);
  });

  it('are asked of the service by transit', () => {
    const asked: PlanQuery[] = [];
    shownBy([[0, 23, 'm21']], { kinds: of('bus'), asked });
    expect(asked.findLast(({ transitModes }) => transitModes !== undefined)?.transitModes).toEqual(['subway', 'rail', 'tram']);
  });

  it('take back a mode chosen again, in their order', () => {
    expect(kindsShown(shownBy([[0, 23, 'm21']], { kinds: from(['tram', 'bus', 'tram'] as const) }))).toEqual([
      'subway',
      'rail',
      'tram'
    ]);
  });
});
