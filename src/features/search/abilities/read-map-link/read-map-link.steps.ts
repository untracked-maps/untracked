import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { firstValueFrom, lastValueFrom, of } from 'rxjs';
import type { Place } from '../../domain/place';
import type { SharedLink } from './domain/linked-place';
import { type LinkEntered, readMapLink } from './domain/read-map-link';
import { lazyLinkFinder } from './implementation/lazy/lazy-link-finder';

type LinkWorld = World & {
  places: readonly Place[];
  read: SharedLink | undefined;
  entered: LinkEntered;
};

const DECIMALS = 5;

const placeOf = ({ id = '', name = '', latitude, longitude, ...row }: Record<string, string>): Place => ({
  id,
  name,
  ...(row['other name'] ? { alternateName: [row['other name']] } : {}),
  kind: 'cafe',
  address: { postalCode: '75006', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { latitude: Number(latitude), longitude: Number(longitude) },
  fame: 0
});

const reading = (world: LinkWorld, text: string): ReturnType<ReturnType<typeof readMapLink>> =>
  readMapLink({ loadLinkFinder: lazyLinkFinder(() => of(world.places)) })({ query: of(text), entered: of(text) });

const pinOf = (link: SharedLink | undefined): readonly unknown[] =>
  link?.kind === 'pin' ? [link.at.latitude.toFixed(DECIMALS), link.at.longitude.toFixed(DECIMALS), link.name] : [link?.kind];

Given('these places to link to', function thesePlacesToLinkTo(this: LinkWorld, table: DataTable) {
  this.places = table.hashes().map(placeOf);
});

When('the visitor pastes {string}', async function theVisitorPastes(this: LinkWorld, text: string) {
  this.read = await lastValueFrom(reading(this, text).link);
});

When('the visitor presses Enter on {string}', async function theVisitorPressesEnter(this: LinkWorld, text: string) {
  this.entered = await firstValueFrom(reading(this, text).entered);
});

Then('the link opens the place {string}', function theLinkOpensThePlace(this: LinkWorld, id: string) {
  assert.equal(this.read?.kind === 'place' ? this.read.place.id : this.read?.kind, id);
});

Then(
  'the link gives a shared position at {float}, {float} named {string}',
  function theLinkGivesNamedPosition(this: LinkWorld, latitude: number, longitude: number, name: string) {
    assert.deepEqual(pinOf(this.read), [latitude.toFixed(DECIMALS), longitude.toFixed(DECIMALS), name]);
  }
);

Then(
  'the link gives a shared position at {float}, {float} with no name',
  function theLinkGivesPosition(this: LinkWorld, latitude: number, longitude: number) {
    assert.deepEqual(pinOf(this.read), [latitude.toFixed(DECIMALS), longitude.toFixed(DECIMALS), undefined]);
  }
);

Then(
  'the link moves the map to {float}, {float} at zoom level {float}',
  function theLinkMovesTheMap(this: LinkWorld, latitude: number, longitude: number, zoom: number) {
    assert.deepEqual(this.read, { kind: 'view', at: { latitude, longitude }, zoom });
  }
);

Then('the link searches {string}', function theLinkSearches(this: LinkWorld, name: string) {
  assert.deepEqual(this.read, { kind: 'name', name });
});

Then('the link is short', function theLinkIsShort(this: LinkWorld) {
  assert.deepEqual(this.read, { kind: 'short' });
});

Then('the text is not a map link', function theTextIsNoMapLink(this: LinkWorld) {
  assert.equal(this.read, undefined);
});

Then('Enter opens the place {string}', function enterOpensThePlace(this: LinkWorld, id: string) {
  assert.equal(
    this.entered.kind === 'opened' && this.entered.link.kind === 'place' ? this.entered.link.place.id : this.entered.kind,
    id
  );
});

Then('Enter searches {string}', function enterSearches(this: LinkWorld, text: string) {
  assert.deepEqual(this.entered, { kind: 'searched', text });
});

Then('Enter does nothing', function enterDoesNothing(this: LinkWorld) {
  assert.deepEqual(this.entered, { kind: 'short' });
});
