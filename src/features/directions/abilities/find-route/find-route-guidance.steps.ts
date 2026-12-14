import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import type { Guidance } from './domain/guidance';
import { minutesOf } from './domain/itinerary';
import type { FindRouteWorld } from './find-route.steps';

const guidanceOf = ({ directions }: FindRouteWorld): Guidance | undefined =>
  directions.kind === 'routed' ? directions.guidance : undefined;

const guidedOf = (world: FindRouteWorld): Guidance & { readonly kind: 'guided' } => {
  const guidance = guidanceOf(world);
  assert.equal(guidance?.kind, 'guided');
  return guidance;
};

When('the visitor starts the guidance', function theVisitorStartsTheGuidance(this: FindRouteWorld) {
  this.guides.next(true);
});

When('the visitor finishes the guidance', function theVisitorFinishesTheGuidance(this: FindRouteWorld) {
  this.guides.next(false);
});

Then('the visitor can start the guidance', function theVisitorCanStartTheGuidance(this: FindRouteWorld) {
  assert.equal(guidanceOf(this)?.kind, 'ready');
});

Then('the visitor cannot start the guidance', function theVisitorCannotStartTheGuidance(this: FindRouteWorld) {
  assert.equal(guidanceOf(this), undefined);
});

Then('the visitor is not guided', function theVisitorIsNotGuided(this: FindRouteWorld) {
  assert.notEqual(guidanceOf(this)?.kind, 'guided');
});

Then(
  'the visitor is guided along a route of {int} minutes',
  function theVisitorIsGuidedAlong(this: FindRouteWorld, minutes: number) {
    assert.equal(minutesOf(guidedOf(this).route), minutes);
  }
);

Then('the guidance arrives at {string}', function theGuidanceArrivesAt(this: FindRouteWorld, time: string) {
  assert.equal(guidedOf(this).arrival.toISOString(), new Date(time).toISOString());
});
