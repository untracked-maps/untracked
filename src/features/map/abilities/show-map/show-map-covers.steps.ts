import { Given } from '@cucumber/cucumber';
import type { MapWorld } from './show-map.steps';

Given('a top bar down to {int} pixels', function aTopBarDownTo(this: MapWorld, topBarBottom: number) {
  this.measures = { ...this.measures, topBarBottom };
});

Given('a sheet {int} pixels tall at the bottom of the map', function aSheetTall(this: MapWorld, height: number) {
  this.measures = { ...this.measures, sheet: { layout: 'bottom', height } };
});

Given('credits {int} pixels tall above the sheet', function creditsAboveTheSheet(this: MapWorld, aboveSheet: number) {
  this.measures = { ...this.measures, aboveSheet };
});

Given(
  'a side panel {int} pixels wide, ending {int} pixels from the left of the map',
  function aSidePanel(this: MapWorld, width: number, end: number) {
    this.measures = { ...this.measures, sheet: { layout: 'side', width, end } };
  }
);
