import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { firstValueFrom, type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import type { CategoryChoice, CategoryKey } from '../../domain/categories';
import type { Coordinates, LoadPlaces, Place } from '../../domain/place';
import type { Where, Zone } from '../../domain/zone';
import { categoryNamedIn } from './domain/category-words';
import type { ListChoice } from './domain/list-choice';
import type { WallClock } from './domain/moments';
import { type NamedCategory, namedCategory } from './domain/named-category';
import { zoneFramedAt } from './domain/places-found';
import type { MapArea } from './domain/places-in-area';
import { type KindSearch, searchByType } from './domain/search-by-type';
import { prerenderedPlacesIn } from './implementation/prerendered/prerendered-places-in-area';

type ZoneWorld = World & {
  loadPlaces: LoadPlaces;
  where: Where | undefined;
  namedInZone: NamedCategory | undefined;
  named: CategoryKey | undefined;
  choice: CategoryChoice | undefined;
  clock: WallClock | undefined;
  search: KindSearch;
};

const HALF_SIDE = 0.01;

const PARIS: MapArea = {
  bounds: { north: 48.8866, east: 2.4022, south: 48.8266, west: 2.3022 },
  center: { latitude: 48.8566, longitude: 2.3522 }
};

const FAR_AWAY: MapArea = {
  bounds: { north: 48.8925, east: 2.3864, south: 48.8325, west: 2.2864 },
  center: { latitude: 48.8625, longitude: 2.3364 }
};

const zoneAt = (name: string, center: Coordinates): Zone => ({
  name,
  center,
  bounds: {
    west: center.longitude - HALF_SIDE,
    south: center.latitude - HALF_SIDE,
    east: center.longitude + HALF_SIDE,
    north: center.latitude + HALF_SIDE
  }
});

const listedIn = async (world: ZoneWorld, chosen: ListChoice, stops: string, stopArea: MapArea): Promise<void> => {
  const loadPlaces = (): Observable<readonly Place[]> => world.loadPlaces();
  await firstValueFrom(loadPlaces());
  new TestScheduler(assert.deepEqual).run(({ cold, flush }) => {
    searchByType({ loadPlacesIn: prerenderedPlacesIn(loadPlaces) })({
      chosen: cold('-k', { k: chosen }),
      mapView: of(PARIS),
      stops: cold(stops, { s: stopArea })
    }).subscribe((search) => {
      world.search = search;
    });
    flush();
  });
};

When('the visitor types {string}', function theVisitorTypes(this: ZoneWorld, query: string) {
  namedCategory({ loadCategoryFinder: () => of(categoryNamedIn) })({
    wake: of(undefined),
    query: of(query),
    choice: of(this.choice ?? []),
    where: of(this.where),
    clock: of(this.clock ?? { weekday: 3, minutes: 900 })
  }).subscribe((named) => {
    this.namedInZone = named;
    this.named = named?.category;
  });
});

Given(
  'the zone search reads {string} in the zone {string}',
  function theZoneSearchReadsInTheZone(this: ZoneWorld, what: string, zone: string) {
    this.where = { what, zone: zoneAt(zone, PARIS.center) };
  }
);

Given(
  'the zone search reads {string} in the unknown place {string}',
  function theZoneSearchReadsInAnUnknownPlace(this: ZoneWorld, what: string, unknown: string) {
    this.where = { what, unknown };
  }
);

When(
  'the visitor looks for {string} in a zone centred at longitude {float} and latitude {float}',
  async function theVisitorLooksForInZone(this: ZoneWorld, category: CategoryKey, longitude: number, latitude: number) {
    await listedIn(this, { category, zone: zoneAt('zone', { longitude, latitude }) }, '', PARIS);
  }
);

When(
  'the visitor looks for {string} in a zone centred at longitude {float} and latitude {float}, then stops moving the map far from it',
  async function theVisitorLooksInZoneThenMoves(this: ZoneWorld, category: CategoryKey, longitude: number, latitude: number) {
    await listedIn(this, { category, zone: zoneAt('zone', { longitude, latitude }) }, '-----s', FAR_AWAY);
  }
);

Then(
  'the search field offers the category {string} in {string}',
  function theSearchFieldOffersInZone(this: ZoneWorld, category: string, zone: string) {
    assert.deepEqual(this.namedInZone, { category, zone: zoneAt(zone, PARIS.center) });
  }
);

Then(
  'the search field offers the category {string} around the map, the place {string} being unknown',
  function theSearchFieldOffersAroundTheMap(this: ZoneWorld, category: string, unknown: string) {
    assert.deepEqual(this.namedInZone, { category, unknown });
  }
);

Then('the map is told to frame the zone', function theMapIsToldToFrameTheZone(this: ZoneWorld) {
  const told: unknown[] = [];
  zoneFramedAt(of(this.search)).subscribe((framed) => {
    told.push(framed);
  });
  assert.equal(told.length, 1);
});
