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

When(
  'the visitor walks to longitude {float} and latitude {float}',
  function theVisitorWalks(this: LocateMeWorld, longitude: number, latitude: number) {
    this.walk.next({ kind: 'located', position: { longitude, latitude } });
  }
);

When('the visitor opens a sheet', function theVisitorOpensSomeSheet(this: LocateMeWorld) {
  this.moves.next();
});

When('the visitor leaves the app', function theVisitorLeavesTheApp(this: LocateMeWorld) {
  this.moves.next();
});

Then('the map follows the visitor', function theMapFollows(this: LocateMeWorld) {
  assert.equal(isFollowed(this.status), true);
});

Then('the map does not follow the visitor', function theMapDoesNotFollow(this: LocateMeWorld) {
  assert.equal(isFollowed(this.status), false);
});

Then(
  'the map glides to longitude {float} and latitude {float}',
  function theMapGlides(this: LocateMeWorld, longitude: number, latitude: number) {
    assert.deepEqual(isFollowed(this.status) && this.status.move === 'glide' && this.status.view.center, {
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
