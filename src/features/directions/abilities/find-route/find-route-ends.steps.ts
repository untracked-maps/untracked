import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import type { Endpoint } from './domain/trip';
import { type FindRouteWorld, pathOf, tripShown } from './find-route.steps';

Then(
  'the route starts at longitude {float} and latitude {float}',
  function theRouteStarts(this: FindRouteWorld, longitude: number, latitude: number) {
    assert.deepEqual(pathOf(this).at(0), { longitude, latitude });
  }
);

Then(
  'the route ends at longitude {float} and latitude {float}',
  function theRouteEnds(this: FindRouteWorld, longitude: number, latitude: number) {
    assert.deepEqual(pathOf(this).at(-1), { longitude, latitude });
  }
);

const nameOfEnd = (end: Endpoint | undefined): string | undefined =>
  end?.kind === 'position' ? 'the position of the visitor' : end?.name;

Then('the start is {string}', function theStartIs(this: FindRouteWorld, end: string) {
  assert.equal(nameOfEnd(tripShown(this)?.from), end);
});

Then('the destination is {string}', function theDestinationIs(this: FindRouteWorld, end: string) {
  assert.equal(nameOfEnd(tripShown(this)?.to), end);
});
