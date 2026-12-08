import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Mode } from '../../domain/mode';
import { type FindRouteWorld, routed, tripShown } from './find-route.steps';

const timeOf = (text: string): string => new Date(text).toISOString();

Given('it is {string}', function itIs(this: FindRouteWorld, time: string) {
  this.now = new Date(time);
});

When('the visitor chooses to leave at {string}', function theVisitorChoosesToLeaveAt(this: FindRouteWorld, time: string) {
  this.times.next({ kind: 'leave', at: new Date(time) });
});

When('the visitor chooses to arrive at {string}', function theVisitorChoosesToArriveAt(this: FindRouteWorld, time: string) {
  this.times.next({ kind: 'arrive', at: new Date(time) });
});

When('the visitor chooses to leave now', function theVisitorChoosesToLeaveNow(this: FindRouteWorld) {
  this.times.next(undefined);
});

Then('the route {string} leaves at {string}', function theRouteLeavesAt(this: FindRouteWorld, mode: Mode, time: string) {
  assert.equal(routed(this).routes[mode]?.departure.toISOString(), timeOf(time));
});

Then('the route {string} arrives at {string}', function theRouteArrivesAt(this: FindRouteWorld, mode: Mode, time: string) {
  assert.equal(routed(this).routes[mode]?.arrival.toISOString(), timeOf(time));
});

Then('the trip leaves now', function theTripLeavesNow(this: FindRouteWorld) {
  assert.equal(tripShown(this)?.when, undefined);
});
