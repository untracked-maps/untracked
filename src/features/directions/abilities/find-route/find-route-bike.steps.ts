import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Bike } from '../../domain/bike';
import type { Mode } from '../../domain/mode';
import { type FindRouteWorld, routed } from './find-route.steps';

const SECONDS_PER_HOUR = 3600;
const METRES_PER_KILOMETRE = 1000;

const bikeSpeed = (world: FindRouteWorld): number | undefined =>
  world.asked?.findLast(({ mode }) => mode === 'bike')?.query.cyclingSpeed;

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

Then('the route {string} was asked {int} time(s)', function theRouteWasAsked(this: FindRouteWorld, mode: Mode, times: number) {
  assert.equal(this.asked?.filter((asked) => asked.mode === mode).length, times);
});
