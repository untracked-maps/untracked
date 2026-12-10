import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import type { Mode } from '../../domain/mode';
import type { TrafficLevel } from './domain/itinerary';
import { type FindRouteWorld, routed } from './find-route.steps';

Given(
  'the service knows the usual traffic {string} at {string} for the car',
  function theServiceKnowsTheUsualTraffic(this: FindRouteWorld, level: TrafficLevel, hour: string) {
    this.traffic = { kind: 'usual', level, hour: new Date(hour) };
  }
);

Given('the service estimates the car on free-flowing roads', function theServiceEstimatesOnFreeFlow(this: FindRouteWorld) {
  this.traffic = { kind: 'free-flow' };
});

Then(
  'the route {string} counts the usual traffic {string} at {string}',
  function theRouteCountsTheUsualTraffic(this: FindRouteWorld, mode: Mode, level: TrafficLevel, hour: string) {
    assert.deepEqual(routed(this).routes[mode]?.traffic, { kind: 'usual', level, hour: new Date(hour) });
  }
);

Then('the route {string} is estimated on free-flowing roads', function theRouteIsOnFreeFlow(this: FindRouteWorld, mode: Mode) {
  assert.deepEqual(routed(this).routes[mode]?.traffic, { kind: 'free-flow' });
});

Then('the route {string} says nothing of the traffic', function theRouteSaysNothingOfTraffic(this: FindRouteWorld, mode: Mode) {
  assert.equal(routed(this).routes[mode]?.traffic, undefined);
});
