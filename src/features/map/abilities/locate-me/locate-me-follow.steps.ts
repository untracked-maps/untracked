import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { BehaviorSubject } from 'rxjs';
import { isFollowed, type LocateResult } from './domain/locate-me';
import { type LocateMeWorld, pressed } from './locate-me.steps';

const ZOOM_BEFORE = 13;

Given(
  'the visitor stands at longitude {float} and latitude {float}, facing {int} degrees',
  function theVisitorStandsFacing(this: LocateMeWorld, longitude: number, latitude: number, heading: number) {
    this.walk = new BehaviorSubject<LocateResult>({ kind: 'located', position: { longitude, latitude } });
    this.position = this.walk;
    this.heading = heading;
  }
);

When('the visitor asks to be located at zoom level {int}', function theVisitorAsksAtZoom(this: LocateMeWorld, zoom: number) {
  pressed(this, zoom);
});

When('the visitor asks to be located again', function theVisitorAsksAgain(this: LocateMeWorld) {
  pressed(this, ZOOM_BEFORE);
});

When('the visitor puts north back up with the compass', function theVisitorUsesTheCompass(this: LocateMeWorld) {
  this.norths?.next();
});

When(
  'the visitor walks to longitude {float} and latitude {float}',
  function theVisitorWalks(this: LocateMeWorld, longitude: number, latitude: number) {
    this.walk.next({ kind: 'located', position: { longitude, latitude } });
  }
);

When('the position of the visitor stops arriving in time', function thePositionStopsArriving(this: LocateMeWorld) {
  this.walk.next({ kind: 'timeout' });
});

When('the heading of the visitor arrives at {int} degrees', function theHeadingArrives(this: LocateMeWorld, heading: number) {
  this.facing?.next(heading);
});

Then('the map follows the visitor', function theMapFollows(this: LocateMeWorld) {
  assert.equal(isFollowed(this.status), true);
});

Then('the map does not follow the visitor', function theMapDoesNotFollow(this: LocateMeWorld) {
  assert.equal(isFollowed(this.status), false);
});

Then(
  'the map follows the visitor to longitude {float} and latitude {float}',
  function theMapFollowsTo(this: LocateMeWorld, longitude: number, latitude: number) {
    assert.deepEqual(isFollowed(this.status) && this.status.view.center, {
      longitude,
      latitude
    });
  }
);

Then('the map turns to {int} degrees', function theMapTurns(this: LocateMeWorld, bearing: number) {
  assert.equal(isFollowed(this.status) && this.status.view.bearing, bearing);
});

Then('the map keeps its orientation', function theMapKeepsItsOrientation(this: LocateMeWorld) {
  assert.equal(isFollowed(this.status) && this.status.view.bearing, undefined);
});

Then('the position is asked once', function thePositionIsAskedOnce(this: LocateMeWorld) {
  assert.equal(this.asked, 1);
});

Then('the visitor is told of no problem', function theVisitorIsToldOfNoProblem(this: LocateMeWorld) {
  assert.equal(isFollowed(this.status) && this.status.told, undefined);
});

Then(
  'the visitor is told that their heading is not known yet',
  function theVisitorIsToldTheHeadingIsUnknown(this: LocateMeWorld) {
    assert.equal(isFollowed(this.status) && this.status.told, 'heading-unavailable');
  }
);
