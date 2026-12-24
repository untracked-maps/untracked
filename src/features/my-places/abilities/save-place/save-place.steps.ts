import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { type Observable, of, Subject, type Subscription, throwError } from 'rxjs';
import {
  FIRST_LISTS,
  LIST_COLOURS,
  listsHolding,
  type PlaceList,
  type PlaceLists,
  type SavedPlace
} from '../../domain/place-lists';
import { type ListEdit, type SavedLists, savePlace } from './domain/save-place';

type Visit = {
  readonly edits: Subject<ListEdit>;
  readonly subscription: Subscription;
};

type SavePlaceWorld = World & {
  stored: PlaceLists;
  refusing: boolean;
  shown: readonly SavedLists[];
  visit: Visit | undefined;
  daysGone: number;
  writtenElsewhere: Subject<void>;
};

const FAVOURITES_NAME = 'Favoris';

const FIRST_DAY = Date.parse('2026-12-04T12:00:00Z');

const MILLISECONDS_PER_DAY = 86_400_000;

const dayAfter = (days: number): string => new Date(FIRST_DAY + days * MILLISECONDS_PER_DAY).toISOString().split('T')[0] ?? '';

const METRES_PER_DEGREE_OF_LATITUDE = 110_540;

const NORTH_PER_METRE = 1 / METRES_PER_DEGREE_OF_LATITUDE;

const GRAND_PALAIS = { longitude: 2.3125, latitude: 48.8661 };

const PLACE_AWAY = /^(?<name>.+) (?<metres>\d+) m away$/u;

const placeNamed = (written: string, metresNorth = 0): SavedPlace => {
  const { name = written, metres = String(metresNorth) } = PLACE_AWAY.exec(written)?.groups ?? {};
  const north = Number(metres);
  return {
    id: north === 0 ? name : `${name} ${north}`,
    name,
    coordinates: { ...GRAND_PALAIS, latitude: GRAND_PALAIS.latitude + north * NORTH_PER_METRE }
  };
};

const shownName = (list: PlaceList): string => list.name ?? FAVOURITES_NAME;

const listOf = (name: string, index: number, places: readonly SavedPlace[]): PlaceList =>
  name === FAVOURITES_NAME
    ? { id: 'favourites', icon: 'heart', colour: LIST_COLOURS[0], places }
    : { id: `list-${index}`, name, icon: 'star', colour: '#E0862F', places };

const storeOn =
  (world: SavePlaceWorld) =>
  (lists: PlaceLists): Observable<void> => {
    if (world.refusing) {
      return throwError(() => new Error('The storage is full.'));
    }
    world.stored = lists;
    return of(undefined);
  };

const visitOf = (world: SavePlaceWorld): Visit => {
  const edits = new Subject<ListEdit>();
  const subscription = savePlace({
    storedLists: () => of(world.stored),
    storeLists: storeOn(world),
    favouritesName: FAVOURITES_NAME,
    sharedName: (name) => `${name} (partagée)`,
    today: () => dayAfter(world.daysGone)
  })({ edits, elsewhere: world.writtenElsewhere }).subscribe((saved) => {
    world.shown = [...world.shown, saved];
  });
  return { edits, subscription };
};

const visiting = (world: SavePlaceWorld): Visit => {
  assert.ok(world.visit, 'The visitor is not visiting');
  return world.visit;
};

const lastShown = (world: SavePlaceWorld): SavedLists => {
  const last = world.shown.at(-1);
  assert.ok(last, 'No lists were shown');
  return last;
};

const listNamed = (world: SavePlaceWorld, name: string): PlaceList => {
  const list = lastShown(world).lists.find((shown) => shownName(shown) === name);
  assert.ok(list, `No list is named ${name}`);
  return list;
};

const namesIn = (places: readonly SavedPlace[]): string => places.map(({ name }) => name).join(', ');
const startingWith = (world: SavePlaceWorld, stored: PlaceLists, refusing: boolean): void => {
  Object.assign(world, { stored, refusing, shown: [], daysGone: 0, writtenElsewhere: new Subject<void>() });
  world.visit = visitOf(world);
};

const comingBack = (world: SavePlaceWorld): void => {
  visiting(world).subscription.unsubscribe();
  world.shown = [];
  world.visit = visitOf(world);
};

Given('no saved place on this device', function noSavedPlace(this: SavePlaceWorld) {
  startingWith(this, [], false);
});

Given('{string} saved in {string} on this device', function savedIn(this: SavePlaceWorld, place: string, lists: string) {
  startingWith(
    this,
    lists.split(', ').map((name, index) => listOf(name, index, [placeNamed(place)])),
    false
  );
});

Given('a device that cannot keep the lists', function aDeviceThatCannotKeepTheLists(this: SavePlaceWorld) {
  startingWith(this, FIRST_LISTS, true);
});

When(
  'the visitor touches the list {string} for {string}',
  function theVisitorTouches(this: SavePlaceWorld, list: string, place: string) {
    visiting(this).edits.next({ kind: 'touched', list: listNamed(this, list).id, place: placeNamed(place) });
  }
);

When(
  'the visitor makes the list {string} for {string}',
  function theVisitorMakes(this: SavePlaceWorld, name: string, place: string) {
    visiting(this).edits.next({ kind: 'made', name, place: placeNamed(place) });
  }
);

When('the visitor makes the list {string}', function theVisitorMakesEmpty(this: SavePlaceWorld, name: string) {
  visiting(this).edits.next({ kind: 'made', name });
});

When('{int} days go by', function daysGoBy(this: SavePlaceWorld, days: number) {
  this.daysGone += days;
  comingBack(this);
});

When('the visitor undoes the last change', function theVisitorUndoes(this: SavePlaceWorld) {
  visiting(this).edits.next({ kind: 'undone' });
});

When('the visitor comes back to their places later', function theVisitorComesBack(this: SavePlaceWorld) {
  comingBack(this);
});

Then('the lists are {string}', function theListsAre(this: SavePlaceWorld, names: string) {
  assert.equal(lastShown(this).lists.map(shownName).join(', '), names);
});

Then('the list {string} holds no place', function theListHoldsNoPlace(this: SavePlaceWorld, name: string) {
  assert.equal(listNamed(this, name).places.length, 0);
});

Then('the list {string} holds {string}', function theListHolds(this: SavePlaceWorld, name: string, places: string) {
  assert.equal(namesIn(listNamed(this, name).places), places);
});

Then('the visitor is told the place was saved in {string}', function theVisitorIsToldSaved(this: SavePlaceWorld, name: string) {
  const { told } = lastShown(this);
  assert.equal(told?.kind === 'saved' ? shownName(told.list) : told?.kind, name);
});

Then('the visitor is told the place left their places', function theVisitorIsToldLeft(this: SavePlaceWorld) {
  assert.equal(lastShown(this).told?.kind, 'left');
});

Then('the visitor is told nothing about their places', function theVisitorIsToldNothing(this: SavePlaceWorld) {
  assert.equal(lastShown(this).told, undefined);
});

Then(
  /^"(?<name>[^"]+)" (?<metres>\d+) m away is in (?:"(?<lists>[^"]+)"|no list)$/u,
  function isIn(this: SavePlaceWorld, name: string, metres: string, lists?: string) {
    assert.equal(
      listsHolding(lastShown(this).lists, placeNamed(name, Number(metres)))
        .map(shownName)
        .join(', '),
      lists ?? ''
    );
  }
);
