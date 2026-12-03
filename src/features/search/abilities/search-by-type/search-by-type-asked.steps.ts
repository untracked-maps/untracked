import assert from 'node:assert/strict';
import { type DataTable, Given, When, type World } from '@cucumber/cucumber';
import { of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import type { CategoryKey } from '../../domain/categories';
import type { Place, PlaceKind } from '../../domain/place';
import type { AskedCategory } from './domain/list-choice';
import type { Opening, TableFilter } from './domain/list-filters';
import { type KindSearch, searchByType } from './domain/search-by-type';
import { prerenderedPlacesIn } from './implementation/prerendered/prerendered-places-in-area';

type AskedWorld = World & {
  places: readonly Place[];
  openings: ReadonlyMap<string, Opening>;
  search: KindSearch;
};

type Row = Readonly<Record<string, string>>;

const CENTRE = { longitude: 2.3522, latitude: 48.8566 };

const SPACING = 0.0004;

const KINDS: Readonly<Record<string, PlaceKind>> = { restaurant: 'restaurant', cafe: 'cafe' };

const CATEGORIES: Readonly<Record<string, CategoryKey>> = { restaurants: 'restaurants', cafes: 'cafes' };

const FILTERS: Readonly<Record<string, TableFilter>> = { terrace: 'terrace', takeaway: 'takeaway' };

const servedPlaceOf = ({ name = '', kind = '', cuisine = '', terrace = '' }: Row, rank: number): Place => ({
  id: name,
  name,
  kind: KINDS[kind] ?? 'restaurant',
  ...(cuisine === '' ? {} : { cuisine }),
  address: { postalCode: '75004', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: CENTRE.longitude, latitude: CENTRE.latitude + rank * SPACING },
  fame: 0,
  tags: Object.fromEntries([['outdoor_seating', terrace]])
});

const openingsIn = (rows: readonly Row[]): ReadonlyMap<string, Opening> =>
  new Map(rows.map(({ name = '', opening }) => [name, opening === 'open' ? 'open' : 'closed']));

const chooseAsked = (world: AskedWorld, asked: AskedCategory): void => {
  new TestScheduler(assert.deepEqual).run(({ cold, flush }) => {
    searchByType({ loadPlacesIn: prerenderedPlacesIn(() => of(world.places)), openingsAt: () => of(world.openings) })({
      chosen: cold('-a', { a: asked }),
      mapView: of({ center: CENTRE, bounds: { west: 2.3, south: 48.8, east: 2.4, north: 48.9 } })
    }).subscribe((search) => {
      world.search = search;
    });
    flush();
  });
};

const categoryNamed = (category: string): CategoryKey => CATEGORIES[category] ?? 'restaurants';

Given(
  'these places, their cuisine, their terrace and their opening, around the map',
  function thesePlacesTheirCuisine(this: AskedWorld, table: DataTable) {
    this.places = table.hashes().map(servedPlaceOf);
    this.openings = openingsIn(table.hashes());
  }
);

When(
  'the visitor chooses from the search field the category {string} serving {string}',
  function theVisitorChoosesServing(this: AskedWorld, category: string, dish: string) {
    chooseAsked(this, { category: categoryNamed(category), dish });
  }
);

When(
  'the visitor chooses from the search field the category {string} open now',
  function theVisitorChoosesOpenNow(this: AskedWorld, category: string) {
    chooseAsked(this, { category: categoryNamed(category), when: { kind: 'now' } });
  }
);

When(
  'the visitor chooses from the search field the category {string} with the filters {string}',
  function theVisitorChoosesWithFilters(this: AskedWorld, category: string, filters: string) {
    chooseAsked(this, {
      category: categoryNamed(category),
      active: filters.split(', ').map((filter) => FILTERS[filter] ?? 'terrace')
    });
  }
);
