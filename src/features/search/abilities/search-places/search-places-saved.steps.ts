import assert from 'node:assert/strict';
import { type DataTable, Given, Then, type World } from '@cucumber/cucumber';
import type { Place } from '../../domain/place';
import type { SavedList, SavedPlace, SearchState } from './domain/search-state';

type SavedWorld = World & {
  places: readonly Place[];
  saved?: readonly SavedPlace[];
  state: SearchState;
};

const listNamed = (name: string): SavedList => ({ name, icon: 'heart', colour: '#D63A7A' });

const savedFromPlace = (place: Place, list: string): SavedPlace => ({
  id: place.id,
  name: place.name,
  coordinates: place.coordinates,
  list: listNamed(list)
});

const savedFromRow = (row: Readonly<Partial<Record<string, string>>>, index: number): SavedPlace => ({
  id: `saved-${index}`,
  name: row['name'] ?? '',
  coordinates: { longitude: Number(row['longitude']), latitude: Number(row['latitude']) },
  kind: row['kind'] ?? '',
  address: { postalCode: '75002', addressLocality: 'Paris', addressCountry: 'FR' },
  list: listNamed(row['list'] ?? '')
});

const saving = (world: SavedWorld, saved: readonly SavedPlace[]): void => {
  world.saved = [...(world.saved ?? []), ...saved];
};

Given('the visitor saved {string} in {string}', function theVisitorSaved(this: SavedWorld, name: string, list: string) {
  const place = this.places.find((known) => known.name === name);
  assert.ok(place);
  saving(this, [savedFromPlace(place, list)]);
});

Given('the visitor saved these places found online', function theVisitorSavedOnline(this: SavedWorld, table: DataTable) {
  saving(this, table.hashes().map(savedFromRow));
});

Given(
  'the visitor saved the shared position {string} in Favoris at longitude {float} and latitude {float}',
  function theVisitorSavedTheSharedPosition(this: SavedWorld, name: string, longitude: number, latitude: number) {
    saving(this, [{ id: name, name, kind: 'shared-spot', coordinates: { longitude, latitude }, list: listNamed('Favoris') }]);
  }
);

const listShownFor = (state: SearchState, name: string): string | undefined => {
  if (state.kind !== 'found') {
    return undefined;
  }
  const place = state.places.find((found) => found.name === name);
  return place === undefined ? undefined : state.saved?.get(place.id)?.name;
};

Then('{string} is said to be in {string}', function isSaidToBeIn(this: SavedWorld, name: string, list: string) {
  assert.equal(listShownFor(this.state, name), list);
});

Then('{string} is said to be in no list', function isSaidToBeInNoList(this: SavedWorld, name: string) {
  assert.equal(listShownFor(this.state, name), undefined);
});
