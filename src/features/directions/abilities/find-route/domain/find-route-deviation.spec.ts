import { NEVER, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Bike } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute } from './find-route';
import type { Guidance } from './guidance';
import type { Itinerary, PlanQuery } from './itinerary';
import type { Coordinates } from './trip';

const SOUTH: Coordinates = { longitude: 2.3, latitude: 48.8 };
const NORTH: Coordinates = { longitude: 2.3, latitude: 48.81 };
const EAST: Coordinates = { longitude: 2.31, latitude: 48.8 };
const CAFE: Coordinates = { longitude: 2.305, latitude: 48.805 };
const STARTED = new Date('2026-12-15T09:00:00Z');
const LATER = new Date('2026-12-15T09:07:00Z');
const METRES_PER_DEGREE = 111_320;

type Asked = { readonly from: Coordinates; readonly to: Coordinates; readonly mode: Mode; readonly query: PlanQuery };

type Setting = Partial<{
  readonly to: Coordinates;
  readonly mode: Mode;
  readonly bike: Bike;
  readonly via: boolean;
  readonly pending: boolean;
  readonly passed: number;
}>;

type Drive = { readonly reroutes: Subject<void> } & {
  readonly deviations: Subject<void>;
  readonly passes: Subject<number>;
  readonly clock: { now: Date };
  readonly asked: Asked[];
  readonly seen: Directions[];
};

const legsOf = (from: Coordinates, to: Coordinates, mode: Mode, via?: Coordinates): Itinerary['legs'] =>
  via === undefined
    ? [{ mode, path: [from, to] }]
    : [
        { mode, path: [from, NORTH, via], steps: [{ turn: 'right', distance: 200, at: NORTH }] },
        { mode, path: [via, to] }
      ];

const straight = (from: Coordinates, to: Coordinates, mode: Mode, { at, via }: PlanQuery): Itinerary => ({
  departure: at,
  arrival: at,
  distance: 900,
  legs: legsOf(from, to, mode, via),
  ...(via === undefined ? {} : { stop: { at: via, after: 1, resumes: at } })
});

const driven = ({ to = NORTH, mode = 'walk', bike = 'regular', via = false, pending = false }: Setting = {}): Drive => {
  const drive: Drive = {
    deviations: new Subject<void>(),
    reroutes: new Subject<void>(),
    passes: new Subject<number>(),
    clock: { now: STARTED },
    asked: [],
    seen: []
  };
  const stop = via === true ? { via: { kind: 'point', name: 'Café', at: CAFE } as const } : {};
  findRoute({
    locate: () => NEVER,
    plan: (from, end, asked, query) => {
      const rerouted = from !== SOUTH;
      drive.asked.push(...(rerouted ? [{ from, to: end, mode: asked, query }] : []));
      return rerouted && pending === true ? NEVER : of([straight(from, end, asked, query)]);
    },
    keptMode: () => of(undefined),
    keptBike: () => of(bike),
    now: () => drive.clock.now
  })({
    trips: of({
      trip: { from: { kind: 'point', name: 'Gare', at: SOUTH }, to: { kind: 'point', name: 'Lune', at: to }, ...stop },
      mode
    }),
    guides: of(true),
    ...{ passes: drive.passes, deviations: drive.deviations, reroutes: drive.reroutes },
    ...{ retries: NEVER, ends: NEVER, swaps: NEVER, modes: NEVER, bikes: NEVER, names: NEVER, ranks: NEVER },
    ...{ details: NEVER, departures: NEVER, steps: NEVER, lineKinds: NEVER, times: NEVER, stopRemovals: NEVER }
  }).subscribe((shown) => {
    drive.seen.push(shown);
  });
  return drive;
};

const guidedIn = ({ seen }: Drive): Partial<Extract<Guidance, { readonly kind: 'guided' }>> => {
  const shown = seen.at(-1);
  return shown?.kind === 'routed' && shown.guidance?.kind === 'guided' ? shown.guidance : {};
};

const left = (setting: Setting = {}): Drive => {
  const drive = driven(setting);
  drive.passes.next(setting.passed ?? 0);
  drive.deviations.next();
  return drive;
};

const askedAfterLeaving = (setting: Setting = {}): Asked | undefined => {
  const drive = left(setting);
  drive.clock.now = LATER;
  drive.reroutes.next();
  return drive.asked.at(-1);
};

const metresEast = (point: Coordinates | undefined): number =>
  Math.round(((point?.longitude ?? 0) - SOUTH.longitude) * METRES_PER_DEGREE * Math.cos((SOUTH.latitude * Math.PI) / 180));

describe('the visitor who leaves the route', () => {
  it('stands 60 metres to the right of a route going north', () => {
    expect(metresEast(guidedIn(left()).off)).toBe(60);
  });

  it('stays level with the route going north', () => {
    expect(guidedIn(left()).off?.latitude).toBe(SOUTH.latitude);
  });

  it('stands 60 metres to the south of a route going east', () => {
    expect(Math.round((SOUTH.latitude - (guidedIn(left({ to: EAST })).off?.latitude ?? 0)) * METRES_PER_DEGREE)).toBe(60);
  });

  it('steps aside square to a route going north-east', () => {
    expect(metresEast(guidedIn(left({ to: CAFE })).off)).toBe(50);
  });

  it('stands east of a route that does not move', () => {
    expect(metresEast(guidedIn(left({ to: SOUTH })).off)).toBe(60);
  });

  it('cannot leave once arrived', () => {
    expect(guidedIn(left({ passed: 1 })).off).toBeUndefined();
  });

  it('is put back on the route by a step passed', () => {
    const drive = left();
    drive.passes.next(0);
    expect(guidedIn(drive).off).toBeUndefined();
  });

  it('asks for no new route by itself', () => {
    expect(left().asked).toHaveLength(0);
  });

  it('gives a pending new route up by passing a step', () => {
    const drive = left({ pending: true });
    drive.reroutes.next();
    drive.passes.next(0);
    expect(guidedIn(drive).rerouting).toBeUndefined();
  });
});

describe('the new route asked by the visitor', () => {
  it('is not asked while the visitor is on the route', () => {
    const drive = driven();
    drive.reroutes.next();
    expect(drive.asked).toHaveLength(0);
  });

  it('leaves from where the visitor stands', () => {
    const drive = left();
    const { off } = guidedIn(drive);
    drive.reroutes.next();
    expect(drive.asked.at(-1)?.from).toEqual(off);
  });

  it('goes to the end of the route', () => {
    expect(askedAfterLeaving()?.to).toEqual(NORTH);
  });

  it('keeps the mode of the guidance', () => {
    expect(askedAfterLeaving({ mode: 'car' })?.mode).toBe('car');
  });

  it('leaves now', () => {
    expect(askedAfterLeaving()?.query).toMatchObject({ at: LATER, arriveBy: false });
  });

  it('keeps the speed of an electric bike', () => {
    expect(askedAfterLeaving({ mode: 'bike', bike: 'electric' })?.query.cyclingSpeed).toBeGreaterThan(0);
  });

  it('gives no speed to a regular bike', () => {
    expect(askedAfterLeaving({ mode: 'bike' })?.query).not.toHaveProperty('cyclingSpeed');
  });

  it('gives no speed to a car', () => {
    expect(askedAfterLeaving({ mode: 'car', bike: 'electric' })?.query).not.toHaveProperty('cyclingSpeed');
  });
});

describe('the stop on the new route', () => {
  it('is still gone through when ahead after a turn', () => {
    expect(askedAfterLeaving({ via: true, passed: 1 })?.query.via).toEqual(CAFE);
  });

  it('is no longer gone through once passed', () => {
    expect(askedAfterLeaving({ via: true, passed: 2 })?.query).not.toHaveProperty('via');
  });
});
