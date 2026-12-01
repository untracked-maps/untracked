import assert from 'node:assert/strict';
import { Then, type World } from '@cucumber/cucumber';
import { of } from 'rxjs';
import { otherPlacesHidden } from './domain/category-on-map';
import { placesPinnedOf } from './domain/places-found';
import type { KindSearch } from './domain/search-by-type';

type MapWorld = World & {
  search: KindSearch;
};

const pinnedOf = (search: KindSearch): string =>
  search.status === 'found'
    ? placesPinnedOf(search)
        .map(({ name }) => name)
        .join(', ')
    : '';

const hiddenOf = (search: KindSearch): readonly boolean[] => {
  const told: boolean[] = [];
  otherPlacesHidden(of(search)).subscribe((hidden) => {
    told.push(hidden);
  });
  return told;
};

Then('the map pins {string}', function theMapPins(this: MapWorld, names: string) {
  assert.equal(pinnedOf(this.search), names);
});

Then('the map pins no place', function theMapPinsNoPlace(this: MapWorld) {
  assert.equal(pinnedOf(this.search), '');
});

Then('the other places of the map are hidden', function theOtherPlacesAreHidden(this: MapWorld) {
  assert.deepEqual(hiddenOf(this.search), [true]);
});

Then('the other places of the map stay', function theOtherPlacesStay(this: MapWorld) {
  assert.deepEqual(hiddenOf(this.search), [false]);
});
