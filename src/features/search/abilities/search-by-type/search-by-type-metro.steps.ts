import assert from 'node:assert/strict';
import { Then, type World } from '@cucumber/cucumber';
import type { KindSearch } from './domain/search-by-type';

type MetroWorld = World & {
  search: KindSearch;
};

const stationsOf = (search: KindSearch): string =>
  search.status === 'found'
    ? search.places.map(({ name, coordinates }) => `${name} at ${coordinates.longitude}`).join(', ')
    : '';

const timetabledOf = (search: KindSearch): string =>
  search.status === 'found'
    ? search.places
        .filter(({ id }) => search.timetabled?.includes(id))
        .map(({ name }) => name)
        .join(', ')
    : '';

Then('the stations listed are {string}', function theStationsListedAre(this: MetroWorld, stations: string) {
  assert.equal(stationsOf(this.search), stations);
});

Then('the departures are told for {string}', function theDeparturesAreToldFor(this: MetroWorld, names: string) {
  assert.equal(timetabledOf(this.search), names);
});
