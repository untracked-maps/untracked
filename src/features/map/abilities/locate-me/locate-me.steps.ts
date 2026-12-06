import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { type Observable, of, Subject } from 'rxjs';
import { locateAtOpening, type Opening, type OpeningNotice, type Permission } from './domain/locate-at-opening';
import { type LocateMeStatus, type LocateResult, locateMe } from './domain/locate-me';

type LocateMeWorld = World & {
  position: Observable<LocateResult>;
  arrival: Subject<LocateResult>;
  status: LocateMeStatus;
  moves: Subject<void>;
  permission: Permission;
  toldBefore?: readonly OpeningNotice[];
  opening: Opening | undefined;
};

const notAskedYet = (world: LocateMeWorld, permission: Permission): void => {
  world.permission = permission;
  world.arrival = new Subject<LocateResult>();
  world.position = world.arrival;
};

const opened = (world: LocateMeWorld, addressShown: boolean): void => {
  world.moves = new Subject<void>();
  locateAtOpening({
    readPermission: () => of(world.permission),
    locate: () => world.position,
    toldBefore: (notice) => of((world.toldBefore ?? []).includes(notice))
  })({ addressShown, moves: world.moves }).subscribe((opening) => {
    world.opening = opening;
  });
};

Given(
  'the visitor stands at longitude {float} and latitude {float}',
  function theVisitorStandsAt(this: LocateMeWorld, longitude: number, latitude: number) {
    this.position = of({ kind: 'located', position: { longitude, latitude } });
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

When('the visitor asks to be located', function theVisitorAsksToBeLocated(this: LocateMeWorld) {
  this.moves = new Subject<void>();
  locateMe({ locate: () => this.position })({ requests: of(undefined), moves: this.moves }).subscribe((status) => {
    this.status = status;
  });
});

When('the visitor opens the app', function theVisitorOpensTheMap(this: LocateMeWorld) {
  opened(this, false);
});

When(
  'the visitor opens the app on an address that already shows something',
  function theVisitorOpensAnAddressShowingSomething(this: LocateMeWorld) {
    opened(this, true);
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
  'the visitor is told nothing about their position',
  function theVisitorIsToldNothingAboutTheirPosition(this: LocateMeWorld) {
    assert.equal(this.status.kind, 'quiet');
  }
);

Then(
  'the map opens on longitude {float} and latitude {float}',
  function theMapOpensOn(this: LocateMeWorld, longitude: number, latitude: number) {
    assert.deepEqual(this.opening?.view?.center, { longitude, latitude });
  }
);

Then('the map opens at zoom level {float}', function theMapOpensAtZoomLevel(this: LocateMeWorld, zoom: number) {
  assert.equal(this.opening?.view?.zoom, zoom);
});

Then('the map opens where the address says', function theMapOpensWhereTheAddressSays(this: LocateMeWorld) {
  assert.equal(this.opening, undefined);
});

Then('the map stays where the visitor put it', function theMapStaysWhereThePut(this: LocateMeWorld) {
  assert.equal(this.opening, undefined);
});

Then('the map stays where it opened', function theMapStaysWhereItOpened(this: LocateMeWorld) {
  assert.equal(this.opening?.view, undefined);
});

Then('the visitor is not asked for their position', function theVisitorIsNotAsked(this: LocateMeWorld) {
  assert.equal(this.arrival.observed, false);
});

Then('the visitor is told that their position stays on their phone', function theVisitorIsToldItStays(this: LocateMeWorld) {
  assert.equal(this.opening?.notice, 'position-stays-on-device');
});

Then('the visitor is told to tap the arrow to be located', function theVisitorIsToldToTap(this: LocateMeWorld) {
  assert.equal(this.opening?.notice, 'tap-to-locate');
});

Then('the visitor is told nothing at opening', function theVisitorIsToldNothingAtOpening(this: LocateMeWorld) {
  assert.equal(this.opening?.notice, undefined);
});
