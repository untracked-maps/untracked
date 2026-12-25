import { When } from '@cucumber/cucumber';
import { of } from 'rxjs';
import { framedBy, type MapWorld } from './show-map.steps';

When(
  'the visitor touches the exit at {float}, {float}',
  async function theVisitorTouchesTheExit(this: MapWorld, latitude: number, longitude: number) {
    await framedBy(this, { exitsTouched: of({ longitude, latitude }) });
  }
);

When(
  'a view opens at zoom level {float} on {float}, {float}',
  async function aViewOpens(this: MapWorld, zoom: number, latitude: number, longitude: number) {
    await framedBy(this, { viewsOpened: of({ at: { longitude, latitude }, zoom }) });
  }
);
