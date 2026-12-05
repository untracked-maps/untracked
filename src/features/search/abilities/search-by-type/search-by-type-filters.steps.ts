import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { type CategoryKey, MY_PLACES, ROW_KEYS } from '../../domain/categories';
import { PLACE_KINDS, type Place, type PlaceKind } from '../../domain/place';
import type { Opening, TableFilter } from './domain/list-filters';
import type { MapArea } from './domain/places-in-area';
import { type KindSearch, searchByType } from './domain/search-by-type';
import { prerenderedPlacesIn } from './implementation/prerendered/prerendered-places-in-area';

type FiltersWorld = World & {
  places: readonly Place[];
  openings: ReadonlyMap<string, Opening>;
  choices: string;
  categories: Readonly<Record<string, CategoryKey | undefined>>;
  moments: string;
  toggled: string;
  filter: TableFilter;
  search: KindSearch;
};

const AREA: MapArea = {
  center: { longitude: 2.3522, latitude: 48.8566 },
  bounds: { west: 2.3, south: 48.82, east: 2.4, north: 48.89 }
};

const STEP = 0.0005;

const KINDS: ReadonlySet<string> = new Set(PLACE_KINDS);

const isKind = (kind: string): kind is PlaceKind => KINDS.has(kind);

const CATEGORIES: ReadonlySet<string> = new Set(ROW_KEYS.filter((key) => key !== MY_PLACES));

const isCategory = (key: string): key is CategoryKey => CATEGORIES.has(key);

const FILTERS: Readonly<Record<string, TableFilter>> = {
  terrace: 'terrace',
  vegetarian: 'vegetarian',
  takeaway: 'takeaway',
  wheelchair: 'wheelchair'
};

const OPENINGS: ReadonlySet<string> = new Set(['open', 'closed']);

const isOpening = (value: string): value is Opening => OPENINGS.has(value);

const kindOf = (kind: string): PlaceKind => {
  assert.ok(isKind(kind));
  return kind;
};

const categoryOf = (key: string): CategoryKey => {
  assert.ok(isCategory(key));
  return key;
};

const filterOf = (key: string): TableFilter => {
  const filter = FILTERS[key];
  assert.ok(filter !== undefined);
  return filter;
};

const searchIn = (world: FiltersWorld): void => {
  new TestScheduler(assert.deepEqual).run(({ cold, flush }) => {
    searchByType({
      loadPlacesIn: prerenderedPlacesIn(() => of(world.places)),
      openingsAt: () => of(world.openings)
    })({
      chosen: cold(world.choices, world.categories),
      mapView: of(AREA),
      moments: cold(world.moments, { n: 'now' }),
      toggled: cold(world.toggled, { t: world.filter }),
      clock: of({ weekday: 1, minutes: 600 })
    }).subscribe((search) => {
      world.search = search;
    });
    flush();
  });
};

const lookFor = (world: FiltersWorld, category: string, moments: string, toggled: string): void => {
  world.categories = { k: categoryOf(category) };
  world.choices = '-k';
  world.moments = moments;
  world.toggled = toggled;
  searchIn(world);
};

const placeOf = ({ name = '', kind = '', terrace = '' }: Readonly<Record<string, string>>, rank: number): Place => ({
  id: name,
  name,
  kind: kindOf(kind),
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: AREA.center.longitude + rank * STEP, latitude: AREA.center.latitude },
  fame: 0,
  ...(terrace === '' ? {} : { tags: Object.fromEntries([['outdoor_seating', terrace]]) })
});

const openingOf = ({ name = '', opening = '' }: Readonly<Record<string, string>>): readonly (readonly [string, Opening])[] =>
  isOpening(opening) ? [[name, opening]] : [];

const namesListed = (search: KindSearch): string =>
  (search.status === 'found' ? search.places.map(({ name }) => name) : []).join(', ');

Given(
  'these places, their terrace and their opening, around the map',
  function thesePlacesAndWhatTheySay(this: FiltersWorld, table: DataTable) {
    this.places = table.hashes().map(placeOf);
    this.openings = new Map(table.hashes().flatMap(openingOf));
    this.filter = 'terrace';
  }
);

When(
  'the visitor looks for {string} with the filter {string}',
  function theVisitorLooksWithFilter(this: FiltersWorld, category: string, filter: string) {
    this.filter = filterOf(filter);
    lookFor(this, category, '', '--t');
  }
);

When('the visitor looks for {string} open now', function theVisitorLooksOpen(this: FiltersWorld, category: string) {
  lookFor(this, category, '--n', '');
});

Given(
  'the visitor looks for {string} open now with the filter {string}',
  function theVisitorLooksOpenWithFilter(this: FiltersWorld, category: string, filter: string) {
    this.filter = filterOf(filter);
    lookFor(this, category, '--n', '---t');
  }
);

When('the visitor goes to the category {string}', function theVisitorGoesTo(this: FiltersWorld, category: string) {
  this.categories = { ...this.categories, o: categoryOf(category) };
  this.choices = `${this.choices}----o`;
  searchIn(this);
});

When(
  'the visitor closes the list and opens the category {string}',
  function theVisitorClosesAndChooses(this: FiltersWorld, category: string) {
    this.categories = { ...this.categories, x: undefined, o: categoryOf(category) };
    this.choices = `${this.choices}----x-o`;
    searchIn(this);
  }
);

Then('the places listed are {string}', function thePlacesListedAre(this: FiltersWorld, names: string) {
  assert.equal(namesListed(this.search), names);
});

Then('no place is kept', function noPlaceIsKept(this: FiltersWorld) {
  assert.equal(namesListed(this.search), '');
});

Then('{int} place(s) is/are set apart', function placesAreSetApart(this: FiltersWorld, count: number) {
  assert.equal(this.search.status === 'found' ? this.search.filters?.apartCount : undefined, count);
});

Then('no filter but the moment is chosen', function noFilterButTheMoment(this: FiltersWorld) {
  assert.deepEqual(this.search.status === 'found' ? [this.search.filters?.when, this.search.filters?.active] : [], [
    { kind: 'now' },
    []
  ]);
});
