import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, Subject } from 'rxjs';
import { type Touch, type TouchedPlace, type TouchOutcome, touchTheMap } from './domain/touch-the-map';

type TouchTheMapWorld = World & {
  picking?: boolean;
  directing?: boolean;
  sheetOpen: Subject<boolean>;
  touched: Subject<Touch>;
  outcome: TouchOutcome;
};

const touchesStarted = (world: TouchTheMapWorld): void => {
  if (world.touched !== undefined) {
    return;
  }
  world.sheetOpen ??= new Subject<boolean>();
  world.touched = new Subject<Touch>();
  touchTheMap({ touched: world.touched, sheetOpen: world.sheetOpen }).subscribe((outcome) => {
    world.outcome = outcome;
  });
};

const touch = (world: TouchTheMapWorld, touched: Touch): void => {
  touchesStarted(world);
  world.touched.next({ ...touched, picking: world.picking === true, directing: world.directing === true });
};

Given('a sheet is open', function aSheetIsOpen(this: TouchTheMapWorld) {
  this.sheetOpen = new BehaviorSubject(true);
});

Given('the visitor is choosing a point of a trip', function theVisitorIsChoosing(this: TouchTheMapWorld) {
  this.picking = true;
});

Given('the visitor no longer chooses a point', function theVisitorNoLongerChooses(this: TouchTheMapWorld) {
  this.picking = false;
});

Given('the visitor follows directions', function theVisitorFollowsDirections(this: TouchTheMapWorld) {
  this.directing = true;
});

Given('the visitor no longer follows directions', function theVisitorNoLongerFollows(this: TouchTheMapWorld) {
  this.directing = false;
});

const placeAt = (id: string, longitude: number, latitude: number): TouchedPlace => ({
  id,
  name: id,
  at: { longitude, latitude }
});

Given('the sheet is closed', function theSheetIsClosed(this: TouchTheMapWorld) {
  this.sheetOpen.next(false);
});

When(
  'the visitor touches the dot of {string} at longitude {float} and latitude {float}',
  function theVisitorTouchesTheDot(this: TouchTheMapWorld, place: string, longitude: number, latitude: number) {
    touch(this, { press: 'touch', spot: { longitude, latitude }, place: placeAt(place, longitude, latitude) });
  }
);

When(
  'the visitor long-presses the dot of {string} at longitude {float} and latitude {float}',
  function theVisitorLongPressesTheDot(this: TouchTheMapWorld, place: string, longitude: number, latitude: number) {
    touch(this, { press: 'long press', spot: { longitude, latitude }, place: placeAt(place, longitude, latitude) });
  }
);

const overThePlace = (press: Touch['press'], bikeStation: string, place: string): Touch => {
  const spot = { longitude: 2.3325, latitude: 48.8541 };
  return { press, spot, place: { id: place, name: place, at: spot }, bikeStation };
};

When(
  'the visitor touches the bike station {string} over the dot of {string}',
  function theVisitorTouchesTheStation(this: TouchTheMapWorld, station: string, place: string) {
    touch(this, overThePlace('touch', station, place));
  }
);

When(
  'the visitor long-presses the bike station {string} over the dot of {string}',
  function theVisitorLongPressesTheStation(this: TouchTheMapWorld, station: string, place: string) {
    touch(this, overThePlace('long press', station, place));
  }
);

When(
  'the visitor touches the map at longitude {float} and latitude {float}',
  function theVisitorTouchesTheMap(this: TouchTheMapWorld, longitude: number, latitude: number) {
    touch(this, { press: 'touch', spot: { longitude, latitude } });
  }
);

When(
  'the visitor long-presses the map at longitude {float} and latitude {float}',
  function theVisitorLongPressesTheMap(this: TouchTheMapWorld, longitude: number, latitude: number) {
    touch(this, { press: 'long press', spot: { longitude, latitude } });
  }
);

Then('the place {string} opens', function thePlaceOpens(this: TouchTheMapWorld, id: string) {
  assert.deepEqual(this.outcome, { kind: 'open place', id });
});

Then(
  'the sheet of the spot at longitude {float} and latitude {float} opens',
  function theSheetOfTheSpotOpens(this: TouchTheMapWorld, longitude: number, latitude: number) {
    assert.deepEqual(this.outcome, { kind: 'inspect spot', spot: { longitude, latitude } });
  }
);

Then(
  'the bikes of the station {string} are told and nothing else changes',
  function theBikesAreTold(this: TouchTheMapWorld, id: string) {
    assert.deepEqual(this.outcome, { kind: 'tell bike station', id });
  }
);

Then('nothing opens', function nothingOpens(this: TouchTheMapWorld) {
  assert.deepEqual(this.outcome, { kind: 'nothing' });
});

Then('the sheet open closes', function theSheetOpenCloses(this: TouchTheMapWorld) {
  assert.deepEqual(this.outcome, { kind: 'close sheet' });
});

Then(
  'the spot at longitude {float} and latitude {float} is taken for the trip',
  function theSpotIsTaken(this: TouchTheMapWorld, longitude: number, latitude: number) {
    assert.deepEqual(this.outcome, { kind: 'take spot', spot: { longitude, latitude } });
  }
);

Then(
  'the place {string} at longitude {float} and latitude {float} is taken for the trip',
  function thePlaceIsTaken(this: TouchTheMapWorld, name: string, longitude: number, latitude: number) {
    assert.deepEqual(this.outcome, { kind: 'take place', name, at: { longitude, latitude } });
  }
);
