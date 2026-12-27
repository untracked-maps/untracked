import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { NEVER, type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { type CategoryKey, MY_PLACES, ROW_KEYS } from '../../domain/categories';
import type { Found } from '../../domain/found';
import type { Place } from '../../domain/place';
import type { Where } from '../../domain/zone';
import { bearsEveryWord } from './domain/bearing';
import type { Entered } from './domain/entered-search';
import { onlineAnswers, type SearchOnline } from './domain/online-answers';
import { mineOf } from './domain/saved-places';
import { searchPlaces } from './domain/search-places';
import type { FindPlaces, SavedPlace, SearchState } from './domain/search-state';
import { searchableIndexOf } from './implementation/minisearch/searchable-index';

type EnteredWorld = World & {
  loadPlaces: () => Observable<readonly Place[]>;
  findPlaces: FindPlaces;
  mapView?: Observable<{ readonly center: Place['coordinates'] }>;
  category?: CategoryKey;
  where?: Where;
  state: SearchState;
  entered: readonly Entered[];
  taken: readonly Found[];
  searchOnline?: SearchOnline;
  saved?: readonly SavedPlace[];
};

const ZONE_HALF_SIDE = 0.05;

const KEYS: ReadonlySet<string> = new Set(ROW_KEYS.filter((key) => key !== MY_PLACES));

const isCategoryKey = (key: string): key is CategoryKey => KEYS.has(key);

type SearchPlaces = ReturnType<ReturnType<typeof searchPlaces>>;

type Cold = Parameters<Parameters<TestScheduler['run']>[0]>[0]['cold'];

const searchOf = (world: EnteredWorld, pressed: string, query: string, cold: Cold): SearchPlaces => {
  const { searchOnline } = world;
  return searchPlaces({
    loadPlaces: world.loadPlaces,
    indexPlaces: () => of(world.findPlaces),
    loadBearing: () => of(bearsEveryWord),
    indexMine: mineOf((places) => of(searchableIndexOf(places))),
    ...(searchOnline === undefined ? {} : { loadOnline: () => of(onlineAnswers({ searchOnline, covers: () => true })) })
  })({
    wake: of(undefined),
    query: cold('-q', { q: query }),
    mapView: world.mapView ?? NEVER,
    entered: cold(pressed, { e: query }),
    taking: cold(pressed, { e: query }),
    category: of(world.category),
    where: of(world.where),
    saved: of(world.saved ?? [])
  });
};

const enter = (world: EnteredWorld, pressed: string, query: string): void => {
  const entered: Entered[] = [];
  const taken: Found[] = [];
  new TestScheduler(assert.deepEqual).run(({ cold, flush }) => {
    const search = searchOf(world, pressed, query, cold);
    search.states.subscribe();
    search.entered.subscribe((outcome) => {
      entered.push(outcome);
    });
    search.taken.subscribe((found) => {
      taken.push(found);
    });
    flush();
  });
  world.entered = entered;
  world.taken = taken;
};

const listedIn = (world: EnteredWorld, query: string): readonly Place[] => {
  const [outcome] = world.entered;
  assert.ok(outcome?.kind === 'listed' && outcome.query === query);
  return outcome.places;
};

Given(
  'the zone search reads {string} in a zone centred at longitude {float} and latitude {float}',
  function theZoneSearchReads(this: EnteredWorld, what: string, longitude: number, latitude: number) {
    this.where = {
      what,
      zone: {
        name: 'zone',
        center: { longitude, latitude },
        bounds: {
          west: longitude - ZONE_HALF_SIDE,
          south: latitude - ZONE_HALF_SIDE,
          east: longitude + ZONE_HALF_SIDE,
          north: latitude + ZONE_HALF_SIDE
        }
      }
    };
  }
);

Given(
  'the text {string} names the category {string}',
  function theTextNamesTheCategory(this: EnteredWorld, _text: string, category: string) {
    assert.ok(isCategoryKey(category));
    this.category = category;
  }
);

Given(
  'the first suggestion for {string} is the address {string}',
  function theFirstSuggestionIsTheAddress(this: EnteredWorld, query: string, name: string) {
    const { findPlaces } = this;
    const address: Found = {
      id: 'address',
      name,
      kind: 'address',
      address: { postalCode: '75013', addressLocality: 'Paris', addressCountry: 'FR' },
      coordinates: { longitude: 2.36, latitude: 48.83 }
    };
    this.findPlaces = (typed, reference, most): readonly Found[] =>
      typed === query && most === undefined ? [address, ...findPlaces(typed, reference)] : findPlaces(typed, reference, most);
  }
);

When('the visitor enters {string}', function theVisitorEnters(this: EnteredWorld, query: string) {
  enter(this, '- 300ms e', query);
});

When(
  'the visitor types {string} and enters it at once',
  function theVisitorTypesAndEntersAtOnce(this: EnteredWorld, query: string) {
    enter(this, '-e', query);
  }
);

Then(
  '{int} places named {string} are listed under {string}',
  function placesNamedAreListed(this: EnteredWorld, count: number, name: string, query: string) {
    assert.deepEqual(
      listedIn(this, query).map((place) => place.name),
      Array.from({ length: count }, () => name)
    );
  }
);

Then('{int} places are listed under {string}', function placesAreListed(this: EnteredWorld, count: number, query: string) {
  assert.equal(listedIn(this, query).length, count);
});

Then('{string} are listed under {string}', function theseAreListed(this: EnteredWorld, names: string, query: string) {
  assert.deepEqual(
    listedIn(this, query).map((place) => place.name),
    names.split(', ')
  );
});

Then(
  'the visitor is told that {int} place(s) is/are found in the zone',
  function theVisitorIsToldHowManyInTheZone(this: EnteredWorld, count: number) {
    assert.equal(this.state.kind === 'not-found' && this.state.inZone, count);
  }
);

Then('the list starts from the centre of the zone', function theListStartsFromTheZone(this: EnteredWorld) {
  const [outcome] = this.entered;
  assert.deepEqual(
    outcome?.kind === 'listed' ? outcome.from : undefined,
    this.where !== undefined && 'zone' in this.where ? this.where.zone.center : undefined
  );
});

Then('the category {string} opens', function theCategoryOpens(this: EnteredWorld, category: string) {
  assert.deepEqual(this.entered, [{ kind: 'category', category }]);
});

Then('{string} opens', function opens(this: EnteredWorld, name: string) {
  assert.deepEqual(
    this.entered.map((outcome) => (outcome.kind === 'opened' ? outcome.found.name : outcome.kind)),
    [name]
  );
});

Then('nothing happens on Enter', function nothingHappensOnEnter(this: EnteredWorld) {
  assert.deepEqual(this.entered, []);
});

export { type EnteredWorld, enter };
