import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import type { Guidance } from './domain/guidance';
import { minutesOf } from './domain/itinerary';
import { manoeuvresOf } from './domain/manoeuvres';
import { type FindRouteWorld, routed } from './find-route.steps';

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

When('the visitor passes to the next step', function theVisitorPassesToTheNextStep(this: FindRouteWorld) {
  this.passes.next(guidedOf(this).current + 1);
});

When('the visitor passes to step {int}', function theVisitorPassesToStep(this: FindRouteWorld, step: number) {
  this.passes.next(step - 1);
});

When('the visitor goes back to the previous step', function theVisitorGoesBackToThePreviousStep(this: FindRouteWorld) {
  this.passes.next(guidedOf(this).current - 1);
});

Then('the guidance is at the manoeuvre {string}', function theGuidanceIsAtTheManoeuvre(this: FindRouteWorld, sign: string) {
  const { route, current } = guidedOf(this);
  assert.equal(manoeuvresOf(route, routed(this).trip)[current]?.sign, sign);
});

When('the visitor confirms the arrival', function theVisitorConfirmsTheArrival(this: FindRouteWorld) {
  this.passes.next(guidedOf(this).current + 1);
});

Then('the visitor has arrived', function theVisitorHasArrived(this: FindRouteWorld) {
  assert.equal(guidedOf(this).arrived, true);
});

Then('the visitor has not arrived', function theVisitorHasNotArrived(this: FindRouteWorld) {
  assert.equal(guidedOf(this).arrived, false);
});

Then('the guidance goes through {string}', function theGuidanceGoesThrough(this: FindRouteWorld, signs: string) {
  const { route } = guidedOf(this);
  assert.equal(
    manoeuvresOf(route, routed(this).trip)
      .map(({ sign }) => sign)
      .join(', '),
    signs
  );
});

Then('the departure is gone', function theDepartureIsGone(this: FindRouteWorld) {
  assert.equal(guidanceOf(this)?.kind, 'missed');
});
