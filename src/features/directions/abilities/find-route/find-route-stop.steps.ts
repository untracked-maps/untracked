import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import type { Mode } from '../../domain/mode';
import type { Endpoint } from './domain/trip';
import { type FindRouteWorld, routed, tripShown } from './find-route.steps';

const nameOfStop = (end: Endpoint | undefined): string | undefined =>
  end?.kind === 'position' ? 'the position of the visitor' : end?.name;

When(
  'the visitor chooses to stop at {string} at longitude {float} and latitude {float}',
  function theVisitorChoosesTheStop(this: FindRouteWorld, name: string, longitude: number, latitude: number) {
    this.ends.next({ field: 'via', end: { kind: 'point', name, at: { longitude, latitude } } });
  }
);

When('the visitor chooses to stop at their position', function theVisitorStopsAtTheirPosition(this: FindRouteWorld) {
  this.ends.next({ field: 'via', end: { kind: 'position' } });
});

When('the visitor removes the stop', function theVisitorRemovesTheStop(this: FindRouteWorld) {
  this.stopRemovals.next();
});

Then(
  'the route stops at longitude {float} and latitude {float}',
  function theRouteStops(this: FindRouteWorld, longitude: number, latitude: number) {
    assert.deepEqual(routed(this).routes.walk?.stop?.at, { longitude, latitude });
  }
);

Then(
  'the route goes straight to longitude {float} and latitude {float}',
  function theRouteGoesStraight(this: FindRouteWorld, longitude: number, latitude: number) {
    assert.deepEqual(
      routed(this).routes.walk?.legs.map(({ path }) => path.at(-1)),
      [{ longitude, latitude }]
    );
  }
);

Then('the route {string} goes on at {string}', function theRouteGoesOnAt(this: FindRouteWorld, mode: Mode, time: string) {
  assert.equal(routed(this).routes[mode]?.stop?.resumes.toISOString(), new Date(time).toISOString());
});

Then('the stop is {string}', function theStopIs(this: FindRouteWorld, stop: string) {
  assert.equal(nameOfStop(tripShown(this)?.via), stop);
});

Then('the trip has no stop', function theTripHasNoStop(this: FindRouteWorld) {
  assert.equal(tripShown(this)?.via, undefined);
});
