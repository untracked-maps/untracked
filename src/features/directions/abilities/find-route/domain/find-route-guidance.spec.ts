import { defer, NEVER, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Bike } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute, type TripAsked } from './find-route';
import type { Itinerary, PlanQuery, Step } from './itinerary';
import type { Coordinates, Trip } from './trip';

const HOME: Coordinates = { longitude: 2.35, latitude: 48.85 };
const BAKERY: Coordinates = { longitude: 2.36, latitude: 48.86 };
const NOW = new Date('2026-12-09T10:00:00Z');
const MINUTES = 60_000;
const STATION = { name: 'Quai', vehiclesAvailable: 3 };
const RENTAL = { systemName: 'Vélib’', url: 'https://velib.test/', from: STATION, to: STATION };
const TO_BAKERY: Trip = {
  from: { kind: 'point', name: 'Maison', at: HOME },
  to: { kind: 'point', name: 'Boulangerie', at: BAKERY }
};

const TURNS: readonly Step[] = [
  { turn: 'depart', distance: 100, at: HOME },
  { turn: 'left', distance: 1400, at: HOME }
];

type Asking = {
  readonly asked?: Partial<TripAsked>;
  readonly guides?: Observable<boolean>;
  readonly passes?: Observable<number>;
  readonly deviations?: Observable<void>;
  readonly reroutes?: Observable<void>;
  readonly bike?: Bike;
  readonly found?: boolean;
  readonly lost?: boolean;
  readonly clock?: Date[];
  readonly minutes?: number;
};

const legsOf = (mode: Mode, query: PlanQuery): Itinerary['legs'] =>
  query.rental === true
    ? [
        { mode: 'walk', path: [HOME, BAKERY] },
        { mode, path: [HOME, BAKERY], rental: RENTAL }
      ]
    : [{ mode, path: [HOME, BAKERY], steps: TURNS }];

const routes =
  (found: boolean, minutes: number) =>
  (_from: Coordinates, _to: Coordinates, mode: Mode, query: PlanQuery): Observable<readonly Itinerary[]> =>
    of(
      found
        ? [
            {
              departure: query.at,
              arrival: new Date(query.at.getTime() + minutes * MINUTES),
              distance: 1500,
              legs: legsOf(mode, query)
            }
          ]
        : []
    );

const shownOf = ({
  asked = {},
  guides = NEVER,
  passes = NEVER,
  deviations = NEVER,
  reroutes = NEVER,
  bike = 'regular',
  found = true,
  lost = false,
  clock = [NOW],
  minutes = 21
}: Asking): Directions | undefined => {
  const seen: Directions[] = [];
  findRoute({
    locate: () => (lost === true ? NEVER : of({ kind: 'located', position: HOME })),
    plan: routes(found, minutes),
    keptMode: () => of(undefined),
    keptBike: () => of(bike),
    now: () => clock.at(-1) ?? NOW
  })({
    trips: of({ trip: TO_BAKERY, mode: 'walk', ...asked }),
    guides,
    passes,
    deviations,
    reroutes,
    ...{ retries: NEVER, ends: NEVER, swaps: NEVER, modes: NEVER, bikes: NEVER, names: NEVER, ranks: NEVER },
    ...{ details: NEVER, departures: NEVER, steps: NEVER, lineKinds: NEVER, times: NEVER, stopRemovals: NEVER }
  }).subscribe((shown) => {
    seen.push(shown);
  });
  return seen.at(-1);
};

const guidanceOf = (asking: Asking): unknown => {
  const shown = shownOf(asking);
  return shown?.kind === 'routed' ? shown.guidance : undefined;
};

describe('the guidance offered along a route', () => {
  it('is ready on foot, leaving now', () => {
    expect(guidanceOf({})).toEqual({ kind: 'ready' });
  });

  it('is ready on the visitor’s own bike', () => {
    expect(guidanceOf({ asked: { mode: 'bike' } })).toEqual({ kind: 'ready' });
  });

  it('is ready on a Vélib’', () => {
    expect(guidanceOf({ asked: { mode: 'bike' }, bike: 'shared' })).toEqual({ kind: 'ready' });
  });

  it('is not offered when leaving later', () => {
    const later: Trip = { ...TO_BAKERY, when: { kind: 'leave', at: new Date(NOW.getTime() + 60 * MINUTES) } };
    expect(guidanceOf({ asked: { trip: later } })).toBeUndefined();
  });

  it('is not offered towards the visitor’s position', () => {
    expect(guidanceOf({ asked: { trip: { ...TO_BAKERY, to: { kind: 'position' } } } })).toBeUndefined();
  });

  it('is not offered without a route', () => {
    expect(guidanceOf({ found: false })).toBeUndefined();
  });
});

describe('the guidance asked where it cannot be given', () => {
  it('does not start without a route', () => {
    expect(guidanceOf({ found: false, guides: of(true) })).toBeUndefined();
  });

  it('does not start while the visitor is being located', () => {
    const fromHere: Trip = { ...TO_BAKERY, from: { kind: 'position' } };
    expect(shownOf({ asked: { trip: fromHere }, guides: of(true), lost: true })?.kind).toBe('locating');
  });
});

const passedOnce = (): Observable<number> => {
  const starts: number[] = [];
  return defer(() => {
    starts.push(starts.length);
    return starts.length === 1 ? of(1) : NEVER;
  });
};

describe('the guidance started later', () => {
  it('arrives later by as much', () => {
    const clock = [NOW];
    const guides = defer(() => {
      clock.push(new Date('2026-12-09T10:05:00Z'));
      return of(true);
    });
    expect(guidanceOf({ clock, guides })).toMatchObject({ arrival: new Date('2026-12-09T10:26:00Z') });
  });
});

describe('the guidance once started', () => {
  it('follows the route chosen', () => {
    expect(guidanceOf({ guides: of(true) })).toMatchObject({ kind: 'guided', route: { distance: 1500 } });
  });

  it('arrives at the time of the start plus the length of the route, in whole minutes', () => {
    expect(guidanceOf({ guides: of(true), minutes: 20.7 })).toMatchObject({ arrival: new Date('2026-12-09T10:21:00Z') });
  });

  it('starts at the first manoeuvre', () => {
    expect(guidanceOf({ guides: of(true) })).toMatchObject({ current: 0 });
  });

  it('goes to the step the visitor passes to', () => {
    expect(guidanceOf({ guides: of(true), passes: of(1) })).toMatchObject({ current: 1 });
  });

  it('stays on the first step when the visitor goes back before it', () => {
    expect(guidanceOf({ guides: of(true), passes: of(-1) })).toMatchObject({ current: 0 });
  });

  it('has not arrived before the visitor confirms it', () => {
    expect(guidanceOf({ guides: of(true), passes: of(1) })).toMatchObject({ arrived: false });
  });

  it('arrives when the visitor passes beyond the last step', () => {
    expect(guidanceOf({ guides: of(true), passes: of(2) })).toMatchObject({ arrived: true });
  });

  it('goes no further than the arrival', () => {
    expect(guidanceOf({ guides: of(true), passes: of(5) })).toMatchObject({ current: 2 });
  });

  it('starts again at the first step', () => {
    expect(guidanceOf({ guides: of(true, false, true), passes: passedOnce() })).toMatchObject({ current: 0 });
  });

  it('is ready again once finished', () => {
    expect(guidanceOf({ guides: of(true, false) })).toEqual({ kind: 'ready' });
  });
});
