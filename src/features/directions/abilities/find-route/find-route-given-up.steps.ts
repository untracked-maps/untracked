import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, NEVER, Subject } from 'rxjs';
import type { TripAsked } from './domain/find-route';
import { givenUpTrips, turnedElsewhere } from './domain/given-up-trip';

type GivenUpWorld = World & {
  asked: BehaviorSubject<TripAsked | undefined>;
  sheet: BehaviorSubject<string | undefined>;
  opened: Subject<void>;
  openedRoute: string | undefined;
};

const destinationOf = (asked: TripAsked | undefined): string | undefined =>
  asked?.trip.to?.kind === 'point' ? asked.trip.to.name : undefined;

Given(
  'the visitor has asked for directions from the sheet of {string}, without network',
  function theVisitorHasAskedWithoutNetwork(this: GivenUpWorld, name: string) {
    this.sheet = new BehaviorSubject<string | undefined>(name);
    this.opened = new Subject<void>();
    this.asked = new BehaviorSubject<TripAsked | undefined>({
      trip: { from: { kind: 'position' }, to: { kind: 'point', name, at: { longitude: 2.36, latitude: 48.86 } } },
      mode: undefined
    });
    givenUpTrips({ trips: this.asked, directing: NEVER, elsewhere: turnedElsewhere(this) }).subscribe(() => {
      this.asked.next(undefined);
    });
  }
);

When('the visitor closes the sheet they asked from', function theVisitorClosesTheSheetAskedFrom(this: GivenUpWorld) {
  this.sheet.next(undefined);
});

When('the visitor opens something else', function theVisitorOpensSomethingElse(this: GivenUpWorld) {
  this.opened.next();
});

When('the network is back for the route', function theNetworkIsBack(this: GivenUpWorld) {
  this.openedRoute = destinationOf(this.asked.getValue());
});

Then('no route opens', function noRouteOpens(this: GivenUpWorld) {
  assert.equal(this.openedRoute, undefined);
});

Then('the route to {string} opens', function theRouteOpens(this: GivenUpWorld, name: string) {
  assert.equal(this.openedRoute, name);
});
