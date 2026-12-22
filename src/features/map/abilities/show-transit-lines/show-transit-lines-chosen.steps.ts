import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { BehaviorSubject, NEVER, type Observable, type ObservedValueOf, of } from 'rxjs';
import { chooseTransitLines } from './domain/choose-transit-lines';
import { showTransitLines } from './domain/show-transit-lines';
import { loadedLines, type TransitWorld } from './show-transit-lines.steps';

type ChosenInputs = Parameters<ReturnType<typeof chooseTransitLines>>[0];

type ChosenWorld = TransitWorld & {
  view: ObservedValueOf<ChosenInputs['view']>;
  overview: ObservedValueOf<ReturnType<ReturnType<typeof chooseTransitLines>>['overviews']> | undefined;
  toldNoLines: boolean;
};

const REACH = 0.05;

const mapOpened = (world: ChosenWorld, chosen: Observable<boolean>): void => {
  world.shown = new BehaviorSubject(true);
  world.toldNoLines = false;
  const linesOnMap = showTransitLines({
    shownTransitLines: () => world.shown.asObservable(),
    loadTransitLines: loadedLines(world)
  });
  const { overviews, noLinesHere } = chooseTransitLines({ linesOnMap })({ chosen, view: of(world.view) });
  overviews.subscribe((overview) => {
    world.overview = overview;
  });
  noLinesHere.subscribe(() => {
    world.toldNoLines = true;
  });
};

Given(
  'a map at zoom {float} on {float}, {float}',
  function aMapAtZoomOn(this: ChosenWorld, zoom: number, latitude: number, longitude: number) {
    this.view = {
      center: { longitude, latitude },
      zoom,
      bounds: { west: longitude - REACH, south: latitude - REACH, east: longitude + REACH, north: latitude + REACH }
    };
  }
);

When('the visitor chooses the transit map', function theVisitorChoosesTheTransitMap(this: ChosenWorld) {
  mapOpened(this, of(true));
});

When('the visitor chooses another map', function theVisitorChoosesAnotherMap(this: ChosenWorld) {
  mapOpened(this, of(false));
});

When('the visitor comes back to the transit map', function theVisitorComesBack(this: ChosenWorld) {
  mapOpened(this, NEVER);
});

Then(
  'the map steps back to zoom {float} on {float}, {float}',
  function theMapStepsBack(this: ChosenWorld, zoom: number, latitude: number, longitude: number) {
    assert.deepEqual(this.overview, { at: { longitude, latitude }, zoom });
  }
);

Then('the map does not step back', function theMapDoesNotStepBack(this: ChosenWorld) {
  assert.equal(this.overview, undefined);
});

Then('the app tells that it has no transit lines here', function theAppTellsNoLines(this: ChosenWorld) {
  assert.equal(this.toldNoLines, true);
});

Then('the app says nothing of the lines', function theAppSaysNothing(this: ChosenWorld) {
  assert.equal(this.toldNoLines, false);
});
