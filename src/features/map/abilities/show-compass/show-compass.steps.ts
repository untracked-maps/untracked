import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, type ObservedValueOf, Subject } from 'rxjs';
import { type ShowCompassPorts, showCompass } from './domain/show-compass';

type Orientation = ObservedValueOf<ReturnType<ShowCompassPorts['orientations']>>;

type CompassWorld = World & {
  orientation: BehaviorSubject<Orientation>;
  presses: Subject<void>;
  guided: BehaviorSubject<boolean>;
  north: number | undefined;
};

const STRAIGHT: Orientation = { bearing: 0, pitch: 0 };

Given('a flat map with north up', function aFlatMap(this: CompassWorld) {
  this.orientation = new BehaviorSubject(STRAIGHT);
  this.presses = new Subject();
  this.guided = new BehaviorSubject(false);
  showCompass({
    orientations: () => this.orientation,
    putNorthUp: () => this.orientation.next(STRAIGHT)
  })({ presses: this.presses, guided: this.guided }).subscribe((north) => {
    this.north = north;
  });
});

When('the visitor turns the map by {int} degrees', function theVisitorTurnsTheMap(this: CompassWorld, bearing: number) {
  this.orientation.next({ ...this.orientation.value, bearing });
});

When('the visitor tilts the map by {int} degrees', function theVisitorTiltsTheMap(this: CompassWorld, pitch: number) {
  this.orientation.next({ ...this.orientation.value, pitch });
});

When('the visitor presses the compass', function theVisitorPressesTheCompass(this: CompassWorld) {
  this.presses.next();
});

When('the guidance takes the map over', function theGuidanceTakesTheMap(this: CompassWorld) {
  this.guided.next(true);
});

Then('the visitor sees the compass', function theVisitorSeesTheCompass(this: CompassWorld) {
  assert.notEqual(this.north, undefined);
});

Then('the visitor sees no compass', function theVisitorSeesNoCompass(this: CompassWorld) {
  assert.equal(this.north, undefined);
});

Then('the map is flat with north up', function theMapIsStraight(this: CompassWorld) {
  assert.deepEqual(this.orientation.value, STRAIGHT);
});
