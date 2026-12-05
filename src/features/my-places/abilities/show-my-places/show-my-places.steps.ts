import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, of } from 'rxjs';
import { FAVOURITES, type PlaceList, type PlaceLists, type SavedPlace, type SharedList } from '../../domain/place-lists';
import { apartFromMyPlaces } from './domain/apart-from-my-places';
import { findMyPlaces, type MyPlace, showMyPlaces } from './domain/show-my-places';

type ShowMyPlacesWorld = World & {
  shown: BehaviorSubject<boolean>;
  listed: BehaviorSubject<readonly SavedPlace[] | undefined>;
  received: BehaviorSubject<SharedList | undefined>;
  lists: PlaceLists;
  onMap: readonly MyPlace[];
  searched: readonly MyPlace[];
  others: readonly SavedPlace[];
};

const FAVOURITES_NAME = 'Favoris';

const METRES_PER_DEGREE_OF_LATITUDE = 110_540;

const ORIGIN = { longitude: 2.3125, latitude: 48.8661 };

const PLACE_AWAY = /^(?<name>.+) (?<metres>\d+) m away$/u;

const placeOf = (written: string): SavedPlace => {
  const away = PLACE_AWAY.exec(written)?.groups;
  const name = away?.['name'] ?? written;
  const metres = Number(away?.['metres'] ?? 0);
  return {
    id: away === undefined ? name : `${name} ${metres}`,
    name,
    coordinates: { ...ORIGIN, latitude: ORIGIN.latitude + metres / METRES_PER_DEGREE_OF_LATITUDE }
  };
};

const placesOf = (written: string): readonly SavedPlace[] => (written === '' ? [] : written.split(', ').map(placeOf));

const listOf = (
  { list: name = '', used = '', places = '', hidden = '' }: Readonly<Record<string, string>>,
  index: number
): PlaceList => ({
  id: name === FAVOURITES_NAME ? FAVOURITES : `list-${index}`,
  ...(name === FAVOURITES_NAME ? {} : { name }),
  icon: name === FAVOURITES_NAME ? 'heart' : 'star',
  colour: name === FAVOURITES_NAME ? '#D63A7A' : '#E0862F',
  places: placesOf(places),
  ...(used === '' ? {} : { used: Number(used) }),
  ...(hidden === 'yes' ? { hidden: true } : {})
});

const listNamed = (world: ShowMyPlacesWorld, { listId }: MyPlace): string =>
  listId === 'received'
    ? `the list received ${world.received.getValue()?.name ?? ''}`
    : (world.lists.find(({ id }) => id === listId)?.name ?? FAVOURITES_NAME);

const namedIn = (world: ShowMyPlacesWorld, places: readonly MyPlace[]): string =>
  places.map((place) => `${place.name} in ${listNamed(world, place)}`).join(', ');

Given('the lists on this device', function theListsOnThisDevice(this: ShowMyPlacesWorld, table: DataTable) {
  const lists = table.hashes().map(listOf);
  this.lists = lists;
  this.shown = new BehaviorSubject(true);
  this.listed = new BehaviorSubject<readonly SavedPlace[] | undefined>(undefined);
  this.received = new BehaviorSubject<SharedList | undefined>(undefined);
  this.onMap = [];
  showMyPlaces({
    lists: new BehaviorSubject(lists),
    shown: this.shown,
    listed: this.listed,
    received: this.received
  }).subscribe((onMap) => {
    this.onMap = onMap;
  });
  findMyPlaces(of(lists)).subscribe((searched) => {
    this.searched = searched;
  });
});

When('the visitor hides their places on the map', function theVisitorHides(this: ShowMyPlacesWorld) {
  this.shown.next(false);
});

When('the visitor shows their places on the map', function theVisitorShows(this: ShowMyPlacesWorld) {
  this.shown.next(true);
});

When('the visitor chooses a category listing {string}', function theVisitorChooses(this: ShowMyPlacesWorld, places: string) {
  this.listed.next(placesOf(places));
});

When(
  'the visitor opens a list {string} received with {string}',
  function theVisitorOpensReceived(this: ShowMyPlacesWorld, name: string, places: string) {
    this.received.next({ name, icon: 'cup', colour: '#7A4FC4', places: placesOf(places) });
  }
);

When('the visitor closes the list received', function theVisitorClosesReceived(this: ShowMyPlacesWorld) {
  this.received.next(undefined);
});

When('the visitor closes the category', function theVisitorCloses(this: ShowMyPlacesWorld) {
  this.listed.next(undefined);
});

Then('the map shows my places {string}', function theMapShows(this: ShowMyPlacesWorld, shown: string) {
  assert.equal(namedIn(this, this.onMap), shown);
});

Then('the map shows none of my places', function theMapShowsNone(this: ShowMyPlacesWorld) {
  assert.equal(this.onMap.length, 0);
});

When('the map shows the places {string}', function theMapShowsThePlaces(this: ShowMyPlacesWorld, places: string) {
  apartFromMyPlaces(of(this.onMap))(of(placesOf(places))).subscribe((others) => {
    this.others = others;
  });
});

Then('the other places shown are {string}', function theOtherPlacesShownAre(this: ShowMyPlacesWorld, names: string) {
  assert.equal(this.others.map(({ name }) => name).join(', '), names);
});

Then('the search knows my places {string}', function theSearchKnows(this: ShowMyPlacesWorld, known: string) {
  assert.equal(namedIn(this, this.searched), known);
});
