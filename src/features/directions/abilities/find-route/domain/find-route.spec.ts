import { BehaviorSubject, from, NEVER, type Observable, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute, type TripAsked } from './find-route';
import type { Itineraries } from './itinerary';
import type { Coordinates } from './trip';

type FindRoutePorts = Parameters<typeof findRoute>[0];
type FindRouteInputs = Parameters<ReturnType<typeof findRoute>>[0];
const HERE = { longitude: 2.35, latitude: 48.85 };
const BAKERY_AT = { longitude: 2.36, latitude: 48.86 };
const STATION_AT = { longitude: 2.37, latitude: 48.84 };
const BAKERY = { kind: 'point', name: 'Boulangerie Lune', at: BAKERY_AT } as const;
const STATION = { kind: 'point', name: 'Gare de Lyon', at: STATION_AT } as const;
const ASKED: TripAsked = { trip: { from: { kind: 'position' }, to: BAKERY }, mode: undefined };
const NOW = new Date('2026-12-07T14:00:00Z');

const straight = (start: Coordinates, end: Coordinates, mode: Mode, departure: Date): Observable<Itineraries> =>
  of([{ departure, arrival: departure, distance: 0, legs: [{ mode, path: [start, end] }] }]);

const ports = (overrides: Partial<FindRoutePorts> = {}): FindRoutePorts => ({
  locate: () => of({ kind: 'located', position: HERE }),
  plan: straight,
  keptMode: () => of(undefined),
  now: () => NOW,
  ...overrides
});

const inputs = (overrides: Partial<FindRouteInputs> = {}): FindRouteInputs => ({
  trips: of(ASKED),
  ends: NEVER,
  swaps: NEVER,
  modes: NEVER,
  names: NEVER,
  ranks: NEVER,
  ...overrides
});

const last = (directions: Observable<Directions>): Directions | undefined => {
  const seen: Directions[] = [];
  directions.subscribe((one) => {
    seen.push(one);
  });
  return seen.at(-1);
};

const pathOf = (directions: Directions | undefined, mode: Mode = 'walk'): readonly Coordinates[] | undefined =>
  directions?.kind === 'routed' ? directions.routes[mode]?.legs[0].path : undefined;

describe('find a route', () => {
  it('is closed until a trip is asked', () => {
    expect(last(findRoute(ports())(inputs({ trips: of(undefined) })))).toEqual({ kind: 'closed' });
  });

  it('goes from the position of the visitor to the destination', () => {
    expect(pathOf(last(findRoute(ports())(inputs())))).toEqual([HERE, BAKERY_AT]);
  });

  it('computes every mode', () => {
    const shown = last(findRoute(ports())(inputs()));
    expect(shown?.kind === 'routed' ? Object.keys(shown.routes) : []).toEqual(['walk', 'bike', 'transit', 'car']);
  });

  it('shows the modes computed so far', () => {
    const plan = (start: Coordinates, end: Coordinates, mode: Mode, departure: Date): Observable<Itineraries> =>
      mode === 'car' ? NEVER : straight(start, end, mode, departure);
    const shown = last(findRoute(ports({ plan }))(inputs()));
    expect(shown?.kind === 'routed' ? Object.keys(shown.routes) : []).toEqual(['walk', 'bike', 'transit']);
  });

  it('keeps the first answer of a mode', () => {
    const plan = (start: Coordinates, end: Coordinates, mode: Mode, departure: Date): Observable<Itineraries> =>
      from<Itineraries[]>([
        [{ departure, arrival: departure, distance: 1, legs: [{ mode, path: [start, end] }] }],
        [{ departure, arrival: departure, distance: 2, legs: [{ mode, path: [start, end] }] }]
      ]);
    const shown = last(findRoute(ports({ plan }))(inputs()));
    expect(shown?.kind === 'routed' ? shown.routes.bike?.distance : undefined).toBe(1);
  });

  it('leaves at the time of the request', () => {
    const shown = last(findRoute(ports())(inputs()));
    expect(shown?.kind === 'routed' ? shown.routes.transit?.departure : undefined).toBe(NOW);
  });
});

describe('find a route from the position of the visitor', () => {
  it('says it is computing while the position is on its way', () => {
    expect(last(findRoute(ports({ locate: () => NEVER }))(inputs()))?.kind).toBe('locating');
  });

  it('asks for the start when the position is refused', () => {
    expect(last(findRoute(ports({ locate: () => of({ kind: 'permission-denied' }) }))(inputs()))).toEqual({
      kind: 'start-needed',
      trip: ASKED.trip,
      field: 'from',
      mode: 'walk'
    });
  });

  it('asks for the destination when it is the position, refused', () => {
    const shown = last(
      findRoute(ports({ locate: () => of({ kind: 'timeout' }) }))(
        inputs({ trips: of({ trip: { from: BAKERY, to: { kind: 'position' } }, mode: undefined }) })
      )
    );
    expect(shown?.kind === 'start-needed' ? shown.field : undefined).toBe('to');
  });

  it('keeps the first answer of the position', () => {
    const locate = (): Observable<{ kind: 'located'; position: Coordinates }> =>
      from([
        { kind: 'located', position: HERE },
        { kind: 'located', position: STATION_AT }
      ] as const);
    expect(pathOf(last(findRoute(ports({ locate }))(inputs())))).toEqual([HERE, BAKERY_AT]);
  });

  it('does not ask for the position of a trip between two points', () => {
    const asked: string[] = [];
    const locate = (): Observable<never> => {
      asked.push('asked');
      return NEVER;
    };
    last(findRoute(ports({ locate }))(inputs({ trips: of({ trip: { from: STATION, to: BAKERY }, mode: undefined }) })));
    expect(asked).toEqual([]);
  });

  it('asks for the position once while the trip changes', () => {
    const asked: string[] = [];
    const locate = (): Observable<{ kind: 'located'; position: Coordinates }> => {
      asked.push('asked');
      return of({ kind: 'located', position: HERE });
    };
    last(findRoute(ports({ locate }))(inputs({ swaps: of(1, 2) })));
    expect(asked).toEqual(['asked']);
  });
});

describe('find a route between the points chosen', () => {
  it('starts from the point chosen', () => {
    const ends = of({ field: 'from', end: STATION } as const);
    expect(pathOf(last(findRoute(ports())(inputs({ ends }))))).toEqual([STATION_AT, BAKERY_AT]);
  });

  it('goes to the point chosen', () => {
    const ends = of({ field: 'to', end: STATION } as const);
    expect(pathOf(last(findRoute(ports())(inputs({ ends }))))).toEqual([HERE, STATION_AT]);
  });

  it('swaps the start and the destination', () => {
    expect(pathOf(last(findRoute(ports())(inputs({ swaps: of(1) }))))).toEqual([BAKERY_AT, HERE]);
  });

  it('forgets the changes of a trip once another is asked', () => {
    const trips = new BehaviorSubject<TripAsked | undefined>(ASKED);
    const swaps = new Subject<void>();
    const directions = findRoute(ports())(inputs({ trips, swaps }));
    const seen: Directions[] = [];
    directions.subscribe((one) => {
      seen.push(one);
    });
    swaps.next();
    trips.next({ trip: { from: { kind: 'position' }, to: STATION }, mode: undefined });
    expect(pathOf(seen.at(-1))).toEqual([HERE, STATION_AT]);
  });
});

describe('find a route in the mode chosen', () => {
  it('shows walking first', () => {
    expect(last(findRoute(ports())(inputs()))).toMatchObject({ mode: 'walk' });
  });

  it('shows the mode kept', () => {
    expect(last(findRoute(ports({ keptMode: () => of('bike') }))(inputs()))).toMatchObject({ mode: 'bike' });
  });

  it('shows the first mode kept', () => {
    expect(last(findRoute(ports({ keptMode: () => from<Mode[]>(['bike', 'car']) }))(inputs()))).toMatchObject({
      mode: 'bike'
    });
  });

  it('shows the mode chosen', () => {
    expect(last(findRoute(ports())(inputs({ modes: of('transit') })))).toMatchObject({ mode: 'transit' });
  });

  it('keeps the mode chosen for the next trip', () => {
    const trips = new BehaviorSubject<TripAsked | undefined>(ASKED);
    const modes = new Subject<Mode>();
    const seen: Directions[] = [];
    findRoute(ports())(inputs({ trips, modes })).subscribe((one) => {
      seen.push(one);
    });
    modes.next('car');
    trips.next(undefined);
    trips.next(ASKED);
    expect(seen.at(-1)).toMatchObject({ mode: 'car' });
  });
});
