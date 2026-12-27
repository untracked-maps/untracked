import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { firstValueFrom, NEVER, type Observable, of, throwError } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import type { CategoryKey } from '../../domain/categories';
import { PLACE_KINDS, type Place } from '../../domain/place';
import type { Where } from '../../domain/zone';
import { bearsEveryWord } from './domain/bearing';
import { onlineAnswers, type SearchOnline } from './domain/online-answers';
import { mineOf } from './domain/saved-places';
import { searchPlaces } from './domain/search-places';
import type { FindPlaces, SavedPlace, SearchState } from './domain/search-state';
import { miniSearchIndex } from './implementation/minisearch/minisearch-index';
import { searchableIndexOf } from './implementation/minisearch/searchable-index';

type SearchPlacesWorld = World & {
  places: readonly Place[];
  loadPlaces: () => Observable<readonly Place[]>;
  findPlaces: FindPlaces;
  mapView: Observable<{ readonly center: Place['coordinates'] }>;
  state: SearchState;
  category?: CategoryKey;
  where?: Where;
  searchOnline?: SearchOnline;
  covered?: boolean;
  saved?: readonly SavedPlace[];
  told: readonly SearchState[];
};

const placesFound = (state: SearchState): readonly string[] =>
  state.kind === 'found' ? state.places.map(({ name }) => name) : [];

const PLACE_KIND_NAMES: ReadonlySet<string> = new Set(PLACE_KINDS);

const isPlaceKind = (kind: string): kind is Place['kind'] => PLACE_KIND_NAMES.has(kind);

const placeKindOf = (kind: string): Place['kind'] => {
  assert.ok(isPlaceKind(kind));
  return kind;
};

const PARIS_CENTRE = { longitude: 2.3522, latitude: 48.8566 };

const otherNamesFrom = (otherNames: string | undefined): Pick<Place, 'alternateName'> =>
  otherNames === undefined || otherNames === '' ? {} : { alternateName: otherNames.split(', ') };

const placeFrom = (row: Readonly<Partial<Record<string, string>>>, index: number): Place => ({
  id: `place-${index}`,
  name: row['name'] ?? '',
  kind: placeKindOf(row['kind'] ?? 'attraction'),
  address: {
    ...(row['house number'] === undefined ? {} : { houseNumber: row['house number'] }),
    street: row['street'] ?? '',
    postalCode: row['postal code'] ?? '75001',
    addressLocality: 'Paris',
    addressCountry: 'FR'
  },
  coordinates: {
    longitude: Number(row['longitude'] ?? PARIS_CENTRE.longitude),
    latitude: Number(row['latitude'] ?? PARIS_CENTRE.latitude)
  },
  fame: Number(row['fame'] ?? 0),
  ...otherNamesFrom(row['other names'])
});

const indexed = async (world: SearchPlacesWorld, places: readonly Place[]): Promise<void> => {
  world.places = places;
  world.mapView = NEVER;
  world.findPlaces = await firstValueFrom(miniSearchIndex(places));
  world.loadPlaces = (): Observable<readonly Place[]> => of(places);
};

Given('these places to search', async function thesePlacesToSearch(this: SearchPlacesWorld, table: DataTable) {
  await indexed(this, table.hashes().map(placeFrom));
});

Given(
  '{int} places to search named {string}',
  async function placesToSearchNamed(this: SearchPlacesWorld, count: number, name: string) {
    await indexed(
      this,
      Array.from({ length: count }, (_, index) => placeFrom({ name }, index))
    );
  }
);

Given('the places to search are on their way', function thePlacesAreOnTheirWay(this: SearchPlacesWorld) {
  this.loadPlaces = (): Observable<readonly Place[]> => NEVER;
});

Given('the places to search cannot be loaded', function thePlacesCannotBeLoaded(this: SearchPlacesWorld) {
  this.loadPlaces = (): Observable<readonly Place[]> => throwError(() => new Error('The places file answered 500.'));
});

Given(
  'the places to search cannot be loaded for the first text',
  function thePlacesCannotBeLoadedAtFirst(this: SearchPlacesWorld) {
    const missed = ['before the text', 'for the first text'];
    const { loadPlaces } = this;
    this.loadPlaces = (): Observable<readonly Place[]> =>
      missed.shift() === undefined ? loadPlaces() : throwError(() => new Error('The places file answered 503.'));
  }
);

Given(
  'the visitor looks at the map around longitude {float} and latitude {float}',
  function theVisitorLooksAround(this: SearchPlacesWorld, longitude: number, latitude: number) {
    this.mapView = of({ center: { longitude, latitude } });
  }
);

const searched = (world: SearchPlacesWorld, typed: string, texts: Readonly<Record<string, string>>): void => {
  const { searchOnline, covered = true } = world;
  const told: SearchState[] = [];
  new TestScheduler(assert.deepEqual).run(({ cold, flush }) => {
    searchPlaces({
      loadPlaces: world.loadPlaces,
      indexPlaces: () => of(world.findPlaces),
      loadBearing: () => of(bearsEveryWord),
      ...(searchOnline === undefined ? {} : { loadOnline: () => of(onlineAnswers({ searchOnline, covers: () => covered })) }),
      indexMine: mineOf((places) => of(searchableIndexOf(places)))
    })({
      wake: of(undefined),
      query: cold(typed, texts),
      mapView: world.mapView,
      category: of(world.category),
      where: of(world.where),
      saved: of(world.saved ?? [])
    }).states.subscribe((state) => {
      told.push(state);
    });
    flush();
  });
  world.told = told;
  world.state = told.at(-1) ?? { kind: 'idle' };
};

When('the visitor searches for {string}', function theVisitorSearchesFor(this: SearchPlacesWorld, query: string) {
  searched(this, '-q', { q: query });
});

When(
  'the visitor searches for {string} then for {string}',
  function theVisitorSearchesTwice(this: SearchPlacesWorld, first: string, second: string) {
    searched(this, '-f 20s s', { f: first, s: second });
  }
);

Then('the first place found is {string}', function theFirstPlaceFoundIs(this: SearchPlacesWorld, name: string) {
  assert.equal(placesFound(this.state)[0], name);
});

Then('the first place found stands in {string}', function theFirstPlaceFoundStandsIn(this: SearchPlacesWorld, street: string) {
  assert.equal(this.state.kind === 'found' && this.state.places[0]?.address?.street, street);
});

Then('the place found after it is {string}', function thePlaceFoundAfterItIs(this: SearchPlacesWorld, name: string) {
  assert.equal(placesFound(this.state)[1], name);
});

Then('{int} places are found', function placesAreFound(this: SearchPlacesWorld, count: number) {
  assert.equal(placesFound(this.state).length, count);
});

Then(
  'the visitor is told that no place is named {string}',
  function theVisitorIsToldNoPlaceIsNamed(this: SearchPlacesWorld, query: string) {
    assert.deepEqual(this.state, { kind: 'not-found', query });
  }
);

Then(
  'the visitor is offered to show the places named {string}',
  function theVisitorIsOfferedTheName(this: SearchPlacesWorld, name: string) {
    assert.equal(this.state.kind === 'found' && this.state.brand, name);
  }
);

Then(
  'the visitor is not offered to show the places of a name',
  function theVisitorIsNotOfferedTheNameOfShops(this: SearchPlacesWorld) {
    assert.equal(this.state.kind === 'found' ? this.state.brand : undefined, undefined);
  }
);

Then('nothing is searched', function nothingIsSearched(this: SearchPlacesWorld) {
  assert.equal(this.state.kind, 'idle');
});

Then('the visitor is told that the search is on its way', function theSearchIsOnItsWay(this: SearchPlacesWorld) {
  assert.equal(this.state.kind, 'searching');
});

Then('the visitor is told that the search is unavailable', function theSearchIsUnavailable(this: SearchPlacesWorld) {
  assert.equal(this.state.kind, 'unavailable');
});
