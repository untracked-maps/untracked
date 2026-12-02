import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { lastValueFrom, of } from 'rxjs';
import type { KnownOutline } from '../../domain/outline';
import type { Place } from '../../domain/place';
import type { Where } from '../../domain/zone';
import { nameZone } from './domain/name-zone';
import { lazyWhereFinder } from './implementation/lazy/lazy-where-finder';

type NameZoneWorld = World & {
  outlines: readonly KnownOutline[];
  places: readonly Place[];
  where: Where | undefined;
};

const HALF_SIDE = 0.005;

const ELSEWHERE = { longitude: 2.35, latitude: 48.85 };

const squareAround = (longitude: number, latitude: number): KnownOutline['outline'] => [
  { longitude: longitude - HALF_SIDE, latitude: latitude - HALF_SIDE },
  { longitude: longitude + HALF_SIDE, latitude: latitude + HALF_SIDE }
];

const placeOf = (name: string, kind: Place['kind'], longitude: number, latitude: number): Place => ({
  id: name,
  name,
  kind,
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude, latitude },
  fame: 0
});

Given('these arrondissements', function theseArrondissements(this: NameZoneWorld, table: DataTable) {
  this.outlines = table.hashes().map(({ name = '', postcode = '', longitude, latitude }) => ({
    name,
    postalCode: postcode,
    outline: squareAround(Number(longitude), Number(latitude))
  }));
});

Given('these stations', function theseStations(this: NameZoneWorld, table: DataTable) {
  this.places = table
    .hashes()
    .map(({ name = '', longitude, latitude }) => placeOf(name, 'station', Number(longitude), Number(latitude)));
});

Given('a place named {string}', function aPlaceNamed(this: NameZoneWorld, name: string) {
  this.places = [...this.places, placeOf(name, 'cafe', ELSEWHERE.longitude, ELSEWHERE.latitude)];
});

When('the visitor searches {string}', async function theVisitorSearches(this: NameZoneWorld, query: string) {
  this.where = await lastValueFrom(
    nameZone({
      loadWhereFinder: lazyWhereFinder(
        () => of(this.places),
        () => of(this.outlines)
      )
    })({
      wake: of(undefined),
      query: of(query)
    })
  );
});

Then('the search looks for {string} in {string}', function theSearchLooksFor(this: NameZoneWorld, what: string, zone: string) {
  assert.deepEqual(
    [this.where?.what, this.where !== undefined && 'zone' in this.where ? this.where.zone.name : undefined],
    [what, zone]
  );
});

Then(
  'the search looks for {string} in the unknown place {string}',
  function theSearchLooksForInUnknown(this: NameZoneWorld, what: string, unknown: string) {
    assert.deepEqual(this.where, { what, unknown });
  }
);

Then('the search names no zone', function theSearchNamesNoZone(this: NameZoneWorld) {
  assert.equal(this.where, undefined);
});
