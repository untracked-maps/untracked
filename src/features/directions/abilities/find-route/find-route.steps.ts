import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { BehaviorSubject, of, Subject } from 'rxjs';
import type { Bike } from '../../domain/bike';
import type { Mode } from '../../domain/mode';
import { type Directions, findRoute, type TripAsked } from './domain/find-route';
import type { LineKind } from './domain/itinerary';
import type { NamedPoint } from './domain/named-points';
import type { ChosenEnd, Coordinates, Field, Trip, TripTime } from './domain/trip';
import { type EntrancesWorld, pointNamed } from './find-route-entrances.steps';
import { DEPARTURE, itinerary, MINUTE } from './find-route-service.steps';
import { type TurnsWorld, turnsOr } from './find-route-turns.steps';
import { type UnroutedWorld, unroutedOr } from './find-route-unrouted.steps';

type Locate = Parameters<typeof findRoute>[0]['locate'];

type FindRouteWorld = UnroutedWorld &
  EntrancesWorld &
  TurnsWorld & {
    position: ReturnType<Locate>;
    lastMode?: Mode;
    lastBike?: Bike;
    suggested?: Mode | undefined;
    fragment?: string;
    trips?: BehaviorSubject<TripAsked | undefined>;
    ends: Subject<ChosenEnd>;
    swaps: Subject<void>;
    modes: Subject<Mode>;
    bikes: Subject<Bike>;
    names: Subject<NamedPoint>;
    ranks: Subject<number>;
    details: Subject<number | undefined>;
    departures: Subject<number>;
    steps: Subject<number | undefined>;
    lineKinds: Subject<LineKind>;
    times: Subject<TripTime | undefined>;
    stopRemovals: Subject<void>;
    retries: Subject<Mode>;
    guides: Subject<boolean>;
    passes: Subject<number>;
    deviations: Subject<void>;
    reroutes: Subject<void>;
    now?: Date;
    directions: Directions;
  };

const opened = (world: FindRouteWorld, trips: BehaviorSubject<TripAsked | undefined>): void => {
  Object.assign(world, {
    trips,
    ends: new Subject<ChosenEnd>(),
    swaps: new Subject<void>(),
    modes: new Subject<Mode>(),
    bikes: new Subject<Bike>(),
    names: new Subject<NamedPoint>(),
    ranks: new Subject<number>(),
    details: new Subject<number | undefined>(),
    departures: new Subject<number>(),
    steps: new Subject<number | undefined>(),
    lineKinds: new Subject<LineKind>(),
    times: new Subject<TripTime | undefined>(),
    stopRemovals: new Subject<void>(),
    retries: new Subject<Mode>(),
    guides: new Subject<boolean>(),
    passes: new Subject<number>(),
    deviations: new Subject<void>(),
    reroutes: new Subject<void>()
  });
  watched(world, trips);
};

const watched = (world: FindRouteWorld, trips: BehaviorSubject<TripAsked | undefined>): void => {
  findRoute({
    locate: () => world.position,
    plan: unroutedOr(world, turnsOr(world, itinerary(world))),
    keptMode: () => of(world.lastMode),
    keptBike: () => of(world.lastBike),
    now: () => world.now ?? DEPARTURE
  })({
    trips,
    ends: world.ends,
    swaps: world.swaps,
    modes: world.modes,
    bikes: world.bikes,
    names: world.names,
    ranks: world.ranks,
    details: world.details,
    departures: world.departures,
    steps: world.steps,
    lineKinds: world.lineKinds,
    ...{ times: world.times, stopRemovals: world.stopRemovals, retries: world.retries, guides: world.guides },
    ...{ passes: world.passes, deviations: world.deviations, reroutes: world.reroutes }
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
    world.ends.next({ field, end: pointNamed(world, name, { longitude, latitude }) });
  };

const pathOf = (world: FindRouteWorld): readonly Coordinates[] =>
  routed(world).routes.walk?.legs.flatMap(({ path }) => path) ?? [];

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

const tripTo = (world: EntrancesWorld, name: string, longitude: number, latitude: number): Trip => ({
  from: { kind: 'position' },
  to: pointNamed(world, name, { longitude, latitude })
});

When(
  'the visitor asks for directions to {string} at longitude {float} and latitude {float}',
  function theVisitorAsksForDirections(this: FindRouteWorld, name: string, longitude: number, latitude: number) {
    asked(this, { trip: tripTo(this, name, longitude, latitude), mode: this.suggested });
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
