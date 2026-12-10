import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Bike } from '../../domain/bike';
import type { Mode } from '../../domain/mode';
import type { PlanQuery } from './domain/itinerary';
import type { WithoutRental } from './domain/route-choice';
import { type FindRouteWorld, routed } from './find-route.steps';

const SECONDS_PER_HOUR = 3600;
const METRES_PER_KILOMETRE = 1000;

const lastBikeAsked = (asking: FindRouteWorld): { readonly query: PlanQuery } | undefined =>
  asking.asked?.findLast(({ mode }) => mode === 'bike');

const bikeSpeed = (asking: FindRouteWorld): number | undefined => lastBikeAsked(asking)?.query.cyclingSpeed;

Given('the visitor last chose the {string} bike', function theVisitorLastChoseTheBike(this: FindRouteWorld, bike: Bike) {
  this.lastBike = bike;
});

When('the visitor chooses the {string} bike', function theVisitorChoosesTheBike(this: FindRouteWorld, bike: Bike) {
  this.bikes.next(bike);
});

Then('the type of bike shown is {string}', function theTypeOfBikeShownIs(this: FindRouteWorld, bike: Bike) {
  assert.equal(routed(this).bike, bike);
});

Then(
  'the bike route is asked at the usual speed of the service',
  function theBikeRouteIsAskedAtTheUsualSpeed(this: FindRouteWorld) {
    assert.equal(bikeSpeed(this), undefined);
  }
);

Then('the bike route is asked at {int} km\\/h', function theBikeRouteIsAskedAt(this: FindRouteWorld, kilometres: number) {
  assert.equal(Math.round(((bikeSpeed(this) ?? 0) * SECONDS_PER_HOUR) / METRES_PER_KILOMETRE), kilometres);
});

Then('the bike route is asked with a shared bike', function theBikeRouteIsAskedShared(this: FindRouteWorld) {
  assert.equal(lastBikeAsked(this)?.query.rental, true);
});

Then('the bike route is asked without a shared bike', function theBikeRouteIsAskedOwn(this: FindRouteWorld) {
  assert.equal(lastBikeAsked(this)?.query.rental, undefined);
});

Then('no bike route is asked with a shared bike', function noBikeRouteIsAskedShared(this: FindRouteWorld) {
  assert.equal(
    this.asked?.some(({ mode, query }) => mode === 'bike' && query.rental === true),
    false
  );
});

Then("the route {string} is ridden on a Vélib'", function theRouteIsRiddenOnRental(this: FindRouteWorld, mode: Mode) {
  assert.equal(
    routed(this).routes[mode]?.legs.some(({ rental }) => rental !== undefined),
    true
  );
});

Then(
  "the Vélib' gives way to the visitor's own bike, as {string}",
  function theRentalGivesWay(this: FindRouteWorld, reason: WithoutRental) {
    assert.equal(routed(this).withoutRental, reason);
  }
);

Then("no Vélib' gives way to the visitor's own bike", function noRentalGivesWay(this: FindRouteWorld) {
  assert.equal(routed(this).withoutRental, undefined);
});

Then('the route {string} was asked {int} time(s)', function theRouteWasAsked(this: FindRouteWorld, mode: Mode, times: number) {
  assert.equal(this.asked?.filter((asked) => asked.mode === mode).length, times);
});
