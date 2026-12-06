import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import type { LocateMeWorld } from './locate-me.steps';

Then(
  'the map opens on longitude {float} and latitude {float}',
  function theMapOpensOn(this: LocateMeWorld, longitude: number, latitude: number) {
    assert.deepEqual(this.opening?.view?.center, { longitude, latitude });
  }
);

Then('the map opens at zoom level {float}', function theMapOpensAtZoomLevel(this: LocateMeWorld, zoom: number) {
  assert.equal(this.opening?.view?.zoom, zoom);
});

Then('the map opens where the address says', function theMapOpensWhereTheAddressSays(this: LocateMeWorld) {
  assert.equal(this.opening, undefined);
});

Then('the map stays where the visitor put it', function theMapStaysWhereThePut(this: LocateMeWorld) {
  assert.equal(this.opening, undefined);
});

Then('the map stays where it opened', function theMapStaysWhereItOpened(this: LocateMeWorld) {
  assert.equal(this.opening?.view, undefined);
});

Then('the visitor is not asked for their position', function theVisitorIsNotAsked(this: LocateMeWorld) {
  assert.equal(this.arrival.observed, false);
});

Then('the visitor is told that their position stays on their phone', function theVisitorIsToldItStays(this: LocateMeWorld) {
  assert.equal(this.opening?.notice, 'position-stays-on-device');
});

Then('the visitor is told to tap the arrow to be located', function theVisitorIsToldToTap(this: LocateMeWorld) {
  assert.equal(this.opening?.notice, 'tap-to-locate');
});

Then('the visitor is told nothing at opening', function theVisitorIsToldNothingAtOpening(this: LocateMeWorld) {
  assert.equal(this.opening?.notice, undefined);
});
