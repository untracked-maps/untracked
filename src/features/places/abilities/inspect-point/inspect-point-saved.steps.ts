import assert from 'node:assert/strict';
import { Then, When, type World } from '@cucumber/cucumber';
import type { Subject } from 'rxjs';
import type { Coordinates, InspectedSpot, LocatedSpot, SharedSpot } from './domain/inspect-point';
import { type SavableSpot, savableSpotOf, savedOpened } from './domain/savable-spot';

type SavedSpotWorld = World & {
  readonly inspected: Subject<Coordinates>;
  readonly located: Subject<LocatedSpot>;
  readonly shared: Subject<SharedSpot>;
  readonly dismissed: Subject<void>;
  readonly spot: InspectedSpot;
  saved: SavableSpot | undefined;
};

const streetOf = ({ houseNumber, street }: LocatedSpot['address']): string => [houseNumber, street].filter(Boolean).join(' ');

Then('the spot can be saved as {string}', function theSpotCanBeSaved(this: SavedSpotWorld, name: string) {
  assert.equal(savableSpotOf(this.spot, streetOf)?.name, name);
});

Then('the spot cannot be saved yet', function theSpotCannotBeSaved(this: SavedSpotWorld) {
  assert.equal(savableSpotOf(this.spot, streetOf), undefined);
});

When('the visitor saves the spot', function theVisitorSavesTheSpot(this: SavedSpotWorld) {
  this.saved = savableSpotOf(this.spot, streetOf);
});

When('the visitor opens the saved spot', function theVisitorOpensTheSavedSpot(this: SavedSpotWorld) {
  assert.ok(this.saved);
  savedOpened({
    inspect: (spot) => this.inspected.next(spot),
    locate: (located) => this.located.next(located),
    share: (shared) => this.shared.next(shared),
    place: () => this.dismissed.next()
  })(this.saved);
});
