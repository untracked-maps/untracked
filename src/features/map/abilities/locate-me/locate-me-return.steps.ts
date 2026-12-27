import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { centreOnReturn } from './domain/centre-on-return';
import type { OpeningView } from './domain/locate-me';
import { type LocateMeWorld, opened } from './locate-me.steps';

type ReturningWorld = LocateMeWorld & {
  open?: boolean;
  returned: OpeningView | undefined;
};

const MINUTE = 60_000;

Given('the visitor uses the installed app', function theVisitorUsesTheInstalledApp(this: ReturningWorld) {
  this.installed = true;
});

Given('the visitor left the app {int} minutes ago', function theVisitorLeft(this: ReturningWorld, minutes: number) {
  this.absence = minutes * MINUTE;
});

Given('something is open over the map', function somethingIsOpen(this: ReturningWorld) {
  this.open = true;
});

When('the visitor opens the app on its own last view', function theVisitorOpensTheLastView(this: ReturningWorld) {
  opened(this, 'last-view');
});

When(
  'the visitor comes back to the app after {int} minutes',
  function theVisitorComesBack(this: ReturningWorld, minutes: number) {
    const clock = new BehaviorSubject(0);
    const seen = new BehaviorSubject(true);
    this.moves = new Subject<void>();
    centreOnReturn({
      readPermission: () => of(this.permission),
      locate: () => this.position,
      now: () => clock.value,
      keepDeparture: () => undefined
    })({ installed: this.installed === true, seen, open: of(this.open === true), moves: this.moves }).subscribe((view) => {
      this.returned = view;
    });
    seen.next(false);
    clock.next(minutes * MINUTE);
    seen.next(true);
  }
);

Then(
  'the map returns to longitude {float} and latitude {float}',
  function theMapReturnsTo(this: ReturningWorld, longitude: number, latitude: number) {
    assert.deepEqual(this.returned?.center, { longitude, latitude });
  }
);

Then('the map does not move', function theMapDoesNotMove(this: ReturningWorld) {
  assert.equal(this.returned, undefined);
});
