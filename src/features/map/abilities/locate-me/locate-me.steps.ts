import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, filter, map, type Observable, of, Subject } from 'rxjs';
import { locateAtOpening, type Opening, type OpeningNotice } from './domain/locate-at-opening';
import { isFollowed, type LocateMeStatus, type LocateResult, locateMe } from './domain/locate-me';

type LocateMeWorld = World & {
  position: Observable<LocateResult>;
  arrival: Subject<LocateResult>;
  walk: BehaviorSubject<LocateResult>;
  heading?: number;
  facing?: BehaviorSubject<number | undefined>;
  asked?: number;
  requests?: Subject<number>;
  norths?: Subject<void>;
  status: LocateMeStatus;
  moves: Subject<void>;
  permission: PermissionState;
  toldBefore?: readonly OpeningNotice[];
  opening: Opening | undefined;
  installed?: boolean;
  absence?: number;
};

type Address = Parameters<ReturnType<typeof locateAtOpening>>[0]['address'];

const ZOOM_BEFORE = 13;

const notAskedYet = (world: LocateMeWorld, permission: PermissionState): void => {
  world.permission = permission;
  world.arrival = new Subject<LocateResult>();
  world.position = world.arrival;
};

const asked = (world: LocateMeWorld): Observable<LocateResult> => {
  world.asked = (world.asked ?? 0) + 1;
  return world.position;
};

const watched = (world: LocateMeWorld, openings: Observable<Opening>): Subject<number> => {
  world.moves ??= new Subject<void>();
  const requests = new Subject<number>();
  const facing = new BehaviorSubject(world.heading);
  world.facing = facing;
  world.norths = new Subject<void>();
  locateMe({ locate: () => asked(world), heading: () => facing })({
    requests,
    norths: world.norths,
    interruptions: world.moves,
    openings: openings.pipe(
      map(({ view }) => view),
      filter((view) => view !== undefined)
    )
  }).subscribe((status) => {
    world.status = status;
  });
  return requests;
};

const opened = (world: LocateMeWorld, address: Address): void => {
  world.moves = new Subject<void>();
  const openings = new Subject<Opening>();
  world.requests = watched(world, openings);
  locateAtOpening({
    readPermission: () => of(world.permission),
    locate: () => world.position,
    toldBefore: (notice) => of((world.toldBefore ?? []).includes(notice)),
    absence: () => world.absence
  })({ address, installed: world.installed === true, moves: world.moves }).subscribe((opening) => {
    world.opening = opening;
    openings.next(opening);
  });
};

const pressed = (world: LocateMeWorld, zoom: number): void => {
  world.requests ??= watched(world, of());
  world.requests.next(zoom);
};

Given(
  'the visitor stands at longitude {float} and latitude {float}',
  function theVisitorStandsAt(this: LocateMeWorld, longitude: number, latitude: number) {
    this.walk = new BehaviorSubject<LocateResult>({ kind: 'located', position: { longitude, latitude } });
    this.position = this.walk;
  }
);

Given('the position of the visitor has not arrived yet', function thePositionHasNotArrivedYet(this: LocateMeWorld) {
  this.arrival = new Subject<LocateResult>();
  this.position = this.arrival;
});

Given('the visitor has already allowed their position', function theVisitorHasAllowed(this: LocateMeWorld) {
  this.permission = 'granted';
});

Given('the visitor has not allowed their position yet', function theVisitorHasNotAllowedYet(this: LocateMeWorld) {
  notAskedYet(this, 'prompt');
});

Given('the visitor has refused their position before', function theVisitorHasRefusedBefore(this: LocateMeWorld) {
  notAskedYet(this, 'denied');
});

Given(
  'the visitor has already been told that their position stays on their phone',
  function theVisitorWasToldItStays(this: LocateMeWorld) {
    this.toldBefore = ['position-stays-on-device'];
  }
);

Given(
  'the visitor has already been told to tap the arrow to be located',
  function theVisitorWasToldToTapTheArrow(this: LocateMeWorld) {
    this.toldBefore = ['tap-to-locate'];
  }
);

Given('the visitor refuses to share their position', function theVisitorRefusesToShare(this: LocateMeWorld) {
  this.position = of({ kind: 'permission-denied' });
});

Given('the device cannot find the position of the visitor', function theDeviceCannotFindThePosition(this: LocateMeWorld) {
  this.position = of({ kind: 'position-unavailable' });
});

Given('the position of the visitor does not arrive in time', function thePositionDoesNotArriveInTime(this: LocateMeWorld) {
  this.position = of({ kind: 'timeout' });
});

When('the visitor asks to be located', function theVisitorAsksToBeLocated(this: LocateMeWorld) {
  pressed(this, ZOOM_BEFORE);
});

When('the visitor opens the app', function theVisitorOpensTheMap(this: LocateMeWorld) {
  opened(this, 'nothing');
});

When(
  'the visitor opens the app on an address that already shows something',
  function theVisitorOpensAnAddressShowingSomething(this: LocateMeWorld) {
    opened(this, 'link');
  }
);

When(
  'the position of the visitor arrives at longitude {float} and latitude {float}',
  function thePositionArrives(this: LocateMeWorld, longitude: number, latitude: number) {
    this.arrival.next({ kind: 'located', position: { longitude, latitude } });
  }
);

When('the visitor moves the map', function theVisitorMovesTheMap(this: LocateMeWorld) {
  this.moves.next();
});

Then(
  'the map is centred on longitude {float} and latitude {float}',
  function theMapIsCentredOn(this: LocateMeWorld, longitude: number, latitude: number) {
    assert.deepEqual(this.status.kind === 'located' && this.status.view.center, { longitude, latitude });
  }
);

Then(
  'the map shows the street at zoom level {int}',
  function theMapShowsTheStreetAtZoomLevel(this: LocateMeWorld, zoom: number) {
    assert.equal(this.status.kind === 'located' && this.status.view.zoom, zoom);
  }
);

Then('the visitor is told that their position is being looked for', function theVisitorIsToldItIsLooking(this: LocateMeWorld) {
  assert.equal(this.status.kind, 'locating');
});

Then('the visitor is told that they did not allow it', function theVisitorIsToldTheyDidNotAllowIt(this: LocateMeWorld) {
  assert.equal(this.status.kind, 'permission-denied');
});

Then('the visitor is told that their position cannot be found', function theVisitorIsToldItCannotBeFound(this: LocateMeWorld) {
  assert.equal(this.status.kind, 'position-unavailable');
});

Then(
  'the visitor is told that their position was not found in time',
  function theVisitorIsToldItWasNotFoundInTime(this: LocateMeWorld) {
    assert.equal(isFollowed(this.status) ? this.status.told : this.status.kind, 'timeout');
  }
);

Then(
  'the visitor is told nothing about their position',
  function theVisitorIsToldNothingAboutTheirPosition(this: LocateMeWorld) {
    assert.equal(this.status.kind, 'quiet');
  }
);

export { type LocateMeWorld, opened, pressed };
