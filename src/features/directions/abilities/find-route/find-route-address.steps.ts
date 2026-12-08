import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { BehaviorSubject } from 'rxjs';
import type { TripAsked } from './domain/find-route';
import { fragmentOfTrip, tripOfFragment } from './domain/trip-fragment';
import { type FindRouteWorld, opened, tripShown } from './find-route.steps';

Given('the page was opened at the address {string}', function thePageWasOpenedAt(this: FindRouteWorld, fragment: string) {
  this.fragment = fragment;
});

When('the visitor opens the page', function theVisitorOpensThePage(this: FindRouteWorld) {
  const trip = tripOfFragment(this.fragment ?? '');
  opened(this, new BehaviorSubject<TripAsked | undefined>(trip === undefined ? undefined : { trip, mode: undefined }));
});

Then('the address of the page holds {string}', function theAddressHoldsThen(this: FindRouteWorld, part: string) {
  assert.ok(decodeURIComponent(fragmentOfTrip(tripShown(this))).includes(part));
});

Then('the address of the page does not hold {string}', function theAddressDoesNotHold(this: FindRouteWorld, part: string) {
  assert.ok(!fragmentOfTrip(tripShown(this)).includes(part));
});

Then('the address of the page holds no trip', function theAddressHoldsNoTrip(this: FindRouteWorld) {
  assert.equal(fragmentOfTrip(tripShown(this)), '');
});
