import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import { lastValueFrom, type Observable, of, toArray } from 'rxjs';
import type { Coordinates } from './domain/show-map';
import { shownAgain } from './domain/shown-again';
import { framedBy, type MapWorld } from './show-map.steps';

type ClosingWorld = MapWorld & { shownAgain: readonly Coordinates[] };

const closedOver = (place: Coordinates | undefined): Observable<Coordinates> =>
  shownAgain({ shown: of(place), covered: of(true, false) });

When(
  'the directions close over a sheet of the place at {float}, {float}',
  async function theDirectionsCloseOver(this: MapWorld, latitude: number, longitude: number) {
    await framedBy(this, { placesOpened: closedOver({ longitude, latitude }) });
  }
);

When('the directions close over no sheet', async function theDirectionsCloseOverNoSheet(this: ClosingWorld) {
  this.shownAgain = await lastValueFrom(closedOver(undefined).pipe(toArray()));
});

Then('the map stays where it is', function theMapStays(this: ClosingWorld) {
  assert.deepEqual(this.shownAgain, []);
});
