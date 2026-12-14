import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import type { Endpoint, Field } from './domain/trip';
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

const sideOf = (world: FindRouteWorld, field: Field): string => {
  const end = tripShown(world)?.[field];
  return end?.kind === 'point' && end.entrance !== undefined ? end.entrance.side : 'no';
};

Then(
  'the destination is reached by its {string} entrance',
  function theDestinationIsReachedBy(this: FindRouteWorld, side: string) {
    assert.equal(sideOf(this, 'to'), side);
  }
);

Then('the destination is reached by no entrance', function theDestinationIsReachedByNoEntrance(this: FindRouteWorld) {
  assert.equal(sideOf(this, 'to'), 'no');
});

Then('the stop is reached by its {string} entrance', function theStopIsReachedBy(this: FindRouteWorld, side: string) {
  assert.equal(sideOf(this, 'via'), side);
});

Then('the start is left by its {string} entrance', function theStartIsLeftBy(this: FindRouteWorld, side: string) {
  assert.equal(sideOf(this, 'from'), side);
});
