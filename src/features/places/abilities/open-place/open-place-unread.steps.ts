import assert from 'node:assert/strict';
import { Given, Then, type World } from '@cucumber/cucumber';
import { defer, type Observable, throwError } from 'rxjs';
import { isUnread, type PlaceSheet, type SheetPlace } from './domain/open-place';

type UnreadWorld = World & {
  places: Observable<readonly SheetPlace[]>;
  listed?: Observable<readonly SheetPlace[]>;
  sheet: PlaceSheet;
};

const missed = (file: string): Observable<never> => throwError(() => new Error(`The ${file} file answered 503.`));

Given('the details of the places to open cannot be loaded', function theDetailsCannotBeLoaded(this: UnreadWorld) {
  this.listed = this.places;
  this.places = missed('details');
});

Given('the places to open cannot be loaded the first time', function thePlacesCannotBeLoadedAtFirst(this: UnreadWorld) {
  const { places } = this;
  const misses = ['first'];
  this.places = defer(() => (misses.shift() === undefined ? places : missed('places')));
});

Then('the sheet says the details of the place could not be read', function theDetailsCouldNotBeRead(this: UnreadWorld) {
  assert.equal(isUnread(this.sheet), true);
});

Then('the sheet does not say the details of the place could not be read', function theDetailsWereRead(this: UnreadWorld) {
  assert.equal(isUnread(this.sheet), false);
});
