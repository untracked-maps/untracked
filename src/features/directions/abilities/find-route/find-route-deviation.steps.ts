import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import type { Guidance } from './domain/guidance';
import type { Coordinates } from './domain/trip';
import type { FindRouteWorld } from './find-route.steps';

const METRES_PER_DEGREE = 111_320;

const DEGREES_PER_HALF_TURN = 180;

const guidedOf = ({ directions }: FindRouteWorld): Guidance & { readonly kind: 'guided' } => {
  const guidance = directions.kind === 'routed' ? directions.guidance : undefined;
  assert.equal(guidance?.kind, 'guided');
  return guidance;
};

When('the visitor simulates leaving the route', function theVisitorSimulatesLeavingTheRoute(this: FindRouteWorld) {
  this.deviations.next();
});

When('the visitor asks for a new route', function theVisitorAsksForNewRoute(this: FindRouteWorld) {
  this.reroutes.next();
});

const START: Coordinates = { longitude: 2.3499, latitude: 48.853 };

const metresEast = (point: Coordinates | undefined): number =>
  Math.round(
    ((point?.longitude ?? START.longitude) - START.longitude) *
      METRES_PER_DEGREE *
      Math.cos((START.latitude * Math.PI) / DEGREES_PER_HALF_TURN)
  );

Then(
  'the visitor stands {int} metres east of the route',
  function theVisitorStandsEastOfTheRoute(this: FindRouteWorld, metres: number) {
    assert.equal(metresEast(guidedOf(this).off), metres);
  }
);

Then(
  'the new route leaves {int} metres east of the start',
  function theNewRouteLeavesEastOfTheStart(this: FindRouteWorld, metres: number) {
    assert.equal(metresEast(guidedOf(this).route.legs[0].path[0]), metres);
  }
);

Then('the visitor is back on the route', function theVisitorIsBackOnTheRoute(this: FindRouteWorld) {
  assert.equal(guidedOf(this).off, undefined);
});

Then('the new route did not come, the service did not answer', function theNewRouteDidNotCome(this: FindRouteWorld) {
  assert.equal(guidedOf(this).rerouting, 'down');
});

Then('the new route did not come, the service found none', function theNewRouteWasNotFound(this: FindRouteWorld) {
  assert.equal(guidedOf(this).rerouting, 'none');
});

Then('the last route asked goes through the stop', function theLastRouteGoesThroughTheStop(this: FindRouteWorld) {
  assert.notEqual(this.asked?.at(-1)?.query.via, undefined);
});

Then('the last route asked goes through no stop', function theLastRouteGoesThroughNoStop(this: FindRouteWorld) {
  assert.equal(this.asked?.at(-1)?.query.via, undefined);
});

Then('the visitor is off the route', function theVisitorIsOffTheRoute(this: FindRouteWorld) {
  assert.notEqual(guidedOf(this).off, undefined);
});

Then('the new route did not come, no line is of use', function theNewRouteHasNoLineOfUse(this: FindRouteWorld) {
  assert.equal(guidedOf(this).rerouting, 'useless');
});

When('the visitor walks instead', function theVisitorWalksInstead(this: FindRouteWorld) {
  this.reroutes.next();
});

Then(
  'the last route asked goes by the same kinds of lines as the first',
  function theLastRouteGoesByTheSameKinds(this: FindRouteWorld) {
    const [first, ...others] = (this.asked ?? []).filter(({ mode }) => mode === 'transit');
    assert.deepEqual(others.at(-1)?.query.transitModes, first?.query.transitModes);
  }
);

Then("the last route asked takes a Vélib'", function theLastRouteTakesRental(this: FindRouteWorld) {
  assert.equal(this.asked?.at(-1)?.query.rental, true);
});

Then("the last route asked takes no Vélib'", function theLastRouteTakesNoRental(this: FindRouteWorld) {
  assert.equal(this.asked?.at(-1)?.query.rental, undefined);
});

Then('the visitor can leave the route here', function theVisitorCanLeaveTheRouteHere(this: FindRouteWorld) {
  assert.equal(guidedOf(this).leavable, true);
});

Then('the visitor cannot leave the route here', function theVisitorCannotLeaveTheRouteHere(this: FindRouteWorld) {
  assert.equal(guidedOf(this).leavable, false);
});
