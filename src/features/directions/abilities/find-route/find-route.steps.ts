import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, type Observable, of, Subject } from 'rxjs';
import type { Mode } from '../../domain/mode';
import { type Directions, findRoute, type NamedPoint, type TripAsked } from './domain/find-route';
import type { Itineraries, Itinerary, PlanQuery } from './domain/itinerary';
import type { ChosenEnd, Coordinates, Field, Trip, TripTime } from './domain/trip';

type Locate = Parameters<typeof findRoute>[0]['locate'];

type Timed = { readonly minutes: number; readonly metres: number };

type FindRouteWorld = World & {
  position: ReturnType<Locate>;
  minutes?: Partial<Record<Mode, number>>;
  onFoot?: readonly [Timed, ...Timed[]] | undefined;
  lastMode?: Mode;
  suggested?: Mode | undefined;
  fragment?: string;
  trips?: BehaviorSubject<TripAsked | undefined>;
  ends: Subject<ChosenEnd>;
  swaps: Subject<void>;
  modes: Subject<Mode>;
  names: Subject<NamedPoint>;
  ranks: Subject<number>;
  times: Subject<TripTime | undefined>;
  stopRemovals: Subject<void>;
  now?: Date;
  directions: Directions;
};

const DEPARTURE = new Date('2026-12-07T14:00:00Z');
const MINUTE = 60_000;
const ANY_MINUTES = 10;

const legsThrough = (mode: Mode, from: Coordinates, to: Coordinates, via?: Coordinates): Pick<Itinerary, 'legs' | 'stop'> =>
  via === undefined
    ? { legs: [{ mode, path: [from, to] }] }
    : {
        legs: [
          { mode, path: [from, via] },
          { mode, path: [via, to] }
        ],
        stop: { at: via, after: 1, resumes: DEPARTURE }
      };

const itinerary =
  (world: FindRouteWorld) =>
  (from: Coordinates, to: Coordinates, mode: Mode, { at, arriveBy, via }: PlanQuery): Observable<Itineraries> => {
    const timed = (minutes: number, distance: number): Itinerary => {
      const departure = arriveBy ? at.getTime() - minutes * MINUTE : at.getTime();
      return {
        departure: new Date(departure),
        arrival: new Date(departure + minutes * MINUTE),
        distance,
        ...legsThrough(mode, from, to, via)
      };
    };
    const [first, ...others] = (mode === 'walk' ? world.onFoot : undefined) ?? [
      { minutes: world.minutes?.[mode] ?? ANY_MINUTES, metres: 1000 }
    ];
    return of([timed(first.minutes, first.metres), ...others.map(({ minutes, metres }) => timed(minutes, metres))]);
  };

const opened = (world: FindRouteWorld, trips: BehaviorSubject<TripAsked | undefined>): void => {
  world.trips = trips;
  world.ends = new Subject<ChosenEnd>();
  world.swaps = new Subject<void>();
  world.modes = new Subject<Mode>();
  world.names = new Subject<NamedPoint>();
  world.ranks = new Subject<number>();
  world.times = new Subject<TripTime | undefined>();
  world.stopRemovals = new Subject<void>();
  watched(world, trips);
};

const watched = (world: FindRouteWorld, trips: BehaviorSubject<TripAsked | undefined>): void => {
  findRoute({
    locate: () => world.position,
    plan: itinerary(world),
    keptMode: () => of(world.lastMode),
    now: () => world.now ?? DEPARTURE
  })({
    trips,
    ends: world.ends,
    swaps: world.swaps,
    modes: world.modes,
    names: world.names,
    ranks: world.ranks,
    times: world.times,
    stopRemovals: world.stopRemovals
  }).subscribe((directions) => {
    world.directions = directions;
  });
};

const routed = (world: FindRouteWorld): Directions & { kind: 'routed' } => {
  assert.equal(world.directions.kind, 'routed');
  return world.directions;
};

const tripShown = ({ directions }: FindRouteWorld): Trip | undefined =>
  directions.kind === 'closed' ? undefined : directions.trip;

const chose =
  (world: FindRouteWorld, field: Field) =>
  (name: string, longitude: number, latitude: number): void => {
    world.ends.next({ field, end: { kind: 'point', name, at: { longitude, latitude } } });
  };

const pathOf = (world: FindRouteWorld): readonly Coordinates[] =>
  routed(world).routes.walk?.legs.flatMap(({ path }) => path) ?? [];

Given('the routes take:', function theRoutesTake(this: FindRouteWorld, table: DataTable) {
  this.minutes = Object.fromEntries(table.hashes().map(({ mode, minutes }) => [mode, Number(minutes)]));
});

Given('the visitor last chose the {string}', function theVisitorLastChose(this: FindRouteWorld, mode: Mode) {
  this.lastMode = mode;
});

const asked = (world: FindRouteWorld, request: TripAsked): void => {
  if (world.trips === undefined) {
    opened(world, new BehaviorSubject<TripAsked | undefined>(request));
  } else {
    world.trips.next(request);
  }
};

const tripTo = (name: string, longitude: number, latitude: number): Trip => ({
  from: { kind: 'position' },
  to: { kind: 'point', name, at: { longitude, latitude } }
});

When(
  'the visitor asks for directions to {string} at longitude {float} and latitude {float}',
  function theVisitorAsksForDirections(this: FindRouteWorld, name: string, longitude: number, latitude: number) {
    asked(this, { trip: tripTo(name, longitude, latitude), mode: this.suggested });
    this.suggested = undefined;
  }
);

Given('the mode suggested is the {string}', function theModeSuggestedIs(this: FindRouteWorld, mode: Mode) {
  this.suggested = mode;
});

When(
  'the visitor chooses to start from {string} at longitude {float} and latitude {float}',
  function theVisitorChoosesTheStart(this: FindRouteWorld, name: string, longitude: number, latitude: number) {
    chose(this, 'from')(name, longitude, latitude);
  }
);

When(
  'the visitor chooses to go to {string} at longitude {float} and latitude {float}',
  function theVisitorChoosesTheDestination(this: FindRouteWorld, name: string, longitude: number, latitude: number) {
    chose(this, 'to')(name, longitude, latitude);
  }
);

When(
  'the spot at longitude {float} and latitude {float} is named {string}',
  function theSpotIsNamed(this: FindRouteWorld, longitude: number, latitude: number, name: string) {
    this.names.next({ name, at: { longitude, latitude } });
  }
);

When('the visitor swaps the start and the destination', function theVisitorSwaps(this: FindRouteWorld) {
  this.swaps.next();
});

When('the visitor chooses the {string}', function theVisitorChoosesTheMode(this: FindRouteWorld, mode: Mode) {
  this.modes.next(mode);
});

When('the visitor closes the directions', function theVisitorClosesTheDirections(this: FindRouteWorld) {
  this.trips?.next(undefined);
});

Then('the visitor is told that the route is being computed', function theVisitorIsToldItIsComputed(this: FindRouteWorld) {
  assert.equal(this.directions.kind, 'locating');
});

Then('the visitor is asked to choose where to start', function theVisitorIsAskedForTheStart(this: FindRouteWorld) {
  assert.deepEqual(this.directions.kind === 'start-needed' ? this.directions.field : this.directions.kind, 'from');
});

Then('the route {string} takes {int} minutes', function theRouteTakes(this: FindRouteWorld, mode: Mode, minutes: number) {
  const route = routed(this).routes[mode];
  assert.equal(route === undefined ? undefined : (route.arrival.getTime() - route.departure.getTime()) / MINUTE, minutes);
});

Then('the route shown is {string}', function theRouteShownIs(this: FindRouteWorld, mode: Mode) {
  assert.equal(this.directions.kind === 'closed' ? undefined : this.directions.mode, mode);
});

export { type FindRouteWorld, opened, pathOf, routed, tripShown };
