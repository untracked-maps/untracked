import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, defer, of } from 'rxjs';
import { BASEMAPS, type Basemap, chooseBasemap } from './domain/choose-basemap';

const AERIAL_PHOTOS = 'aerial photos';

type BasemapWorld = World & {
  chosen: BehaviorSubject<Basemap>;
  bikeRoute: BehaviorSubject<boolean>;
  fetches: number;
  drawn: string | undefined;
  transitLines: boolean;
  bikeLanes: boolean;
};

const basemap = (name: string): Basemap => BASEMAPS.find((choice) => choice === name) ?? 'plan';

Given('a visitor who never chose a basemap', function aVisitorWhoNeverChose(this: BasemapWorld) {
  this.chosen = new BehaviorSubject<Basemap>('plan');
});

Given(
  'a visitor who chose the {string} basemap on an earlier visit',
  function aVisitorWhoChoseEarlier(this: BasemapWorld, name: string) {
    this.chosen = new BehaviorSubject(basemap(name));
  }
);

When('the map is drawn', function theMapIsDrawn(this: BasemapWorld) {
  this.fetches = 0;
  this.bikeRoute = new BehaviorSubject(false);
  const { satelliteImagery, transitLinesShown, bikeLanesShown } = chooseBasemap({
    chosenBasemap: () => this.chosen.asObservable(),
    loadSatelliteImagery: () =>
      defer(() => {
        this.fetches += 1;
        return of(AERIAL_PHOTOS);
      })
  })({ bikeRoute: this.bikeRoute });
  satelliteImagery.subscribe((imagery) => {
    this.drawn = imagery;
  });
  transitLinesShown.subscribe((shown) => {
    this.transitLines = shown;
  });
  bikeLanesShown.subscribe((shown) => {
    this.bikeLanes = shown;
  });
});

When('the visitor asks for directions by bike', function theVisitorAsksForDirections(this: BasemapWorld) {
  this.bikeRoute.next(true);
});

When('the visitor leaves the directions by bike', function theVisitorLeavesTheDirections(this: BasemapWorld) {
  this.bikeRoute.next(false);
});

When('the visitor chooses the {string} basemap', function theVisitorChooses(this: BasemapWorld, name: string) {
  this.chosen.next(basemap(name));
});

Then('the map draws no aerial photos', function theMapDrawsNoPhotos(this: BasemapWorld) {
  assert.equal(this.drawn, undefined);
});

Then('the map draws the aerial photos', function theMapDrawsThePhotos(this: BasemapWorld) {
  assert.equal(this.drawn, AERIAL_PHOTOS);
});

Then('no aerial photos are fetched', function noPhotosAreFetched(this: BasemapWorld) {
  assert.equal(this.fetches, 0);
});

Then('the transit lines are shown on the basemap', function theTransitLinesAreShown(this: BasemapWorld) {
  assert.equal(this.transitLines, true);
});

Then('the transit lines are not shown on the basemap', function theTransitLinesAreNotShown(this: BasemapWorld) {
  assert.equal(this.transitLines, false);
});

Then('the bike lanes are shown on the basemap', function theBikeLanesAreShown(this: BasemapWorld) {
  assert.equal(this.bikeLanes, true);
});

Then('the bike lanes are not shown on the basemap', function theBikeLanesAreNotShown(this: BasemapWorld) {
  assert.equal(this.bikeLanes, false);
});
