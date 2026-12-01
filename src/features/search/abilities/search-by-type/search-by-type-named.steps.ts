import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { firstValueFrom, type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import type { Coordinates, LoadPlaces, Place } from '../../domain/place';
import type { MapArea } from './domain/places-in-area';
import { type KindSearch, searchByType } from './domain/search-by-type';

type NamedWorld = World & {
  loadPlaces: LoadPlaces;
  mapView: Observable<MapArea> | undefined;
  located?: Coordinates;
  search: KindSearch;
};

const PARIS: MapArea = {
  bounds: { north: 48.8866, east: 2.4022, south: 48.8266, west: 2.3022 },
  center: { latitude: 48.8566, longitude: 2.3522 }
};

const listed = async (world: NamedWorld, name: string, stops: string, stopArea?: MapArea): Promise<void> => {
  const places: readonly Place[] = await firstValueFrom(world.loadPlaces());
  new TestScheduler(assert.deepEqual).run(({ cold, flush }) => {
    searchByType({ loadPlacesIn: () => of([]) })({
      chosen: cold('-n', { n: { name, places } }),
      mapView: world.mapView ?? of(PARIS),
      stops: cold(stops, { s: stopArea ?? PARIS }),
      position: of(world.located)
    }).subscribe((search) => {
      world.search = search;
    });
    flush();
  });
};

Given(
  'the visitor is located at longitude {float} and latitude {float}',
  function theVisitorIsLocatedAt(this: NamedWorld, longitude: number, latitude: number) {
    this.located = { longitude, latitude };
  }
);

When(
  'the visitor lists the places named {string}',
  async function theVisitorListsThePlacesNamed(this: NamedWorld, name: string) {
    await listed(this, name, '');
  }
);

When(
  'the visitor lists the places named {string}, then stops moving the map at longitude {float} and latitude {float}',
  async function theVisitorListsThenMoves(this: NamedWorld, name: string, longitude: number, latitude: number) {
    await listed(this, name, '-----s', { ...PARIS, center: { longitude, latitude } });
  }
);

Then('the places are ordered from the visitor', function thePlacesAreOrderedFromTheVisitor(this: NamedWorld) {
  assert.equal(this.search.status === 'found' && this.search.fromYou, true);
});

Then('the places are ordered from the centre of the map', function thePlacesAreOrderedFromTheCentre(this: NamedWorld) {
  assert.equal(this.search.status === 'found' && this.search.fromYou, false);
});
