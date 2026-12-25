import assert from 'node:assert/strict';
import { Then, When, type World } from '@cucumber/cucumber';
import type { Subject } from 'rxjs';
import type { Coordinates, PlaceList, SavedPlace } from '../../domain/place-lists';
import { type OpenedList, openedList } from './domain/opened-list';
import type { ListEdit, SavedLists } from './domain/save-place';

type ListsWorld = World & {
  shown: readonly SavedLists[];
  visit: { readonly edits: Subject<ListEdit> } | undefined;
  opened: OpenedList | undefined;
};

const FAVOURITES_NAME = 'Favoris';

const METRES_PER_DEGREE_OF_LATITUDE = 110_540;

const NORTH_PER_METRE = 1 / METRES_PER_DEGREE_OF_LATITUDE;

const MAP_ORIGIN: Coordinates = { longitude: 2.3125, latitude: 48.8661 };

const pointAway = (metres: number): Coordinates => ({
  ...MAP_ORIGIN,
  latitude: MAP_ORIGIN.latitude + metres * NORTH_PER_METRE
});

const titleOf = (list: PlaceList): string => list.name ?? FAVOURITES_NAME;

const edited = (world: ListsWorld, edit: ListEdit): void => {
  assert.ok(world.visit, 'The visitor is not visiting');
  world.visit.edits.next(edit);
};

const latest = (world: ListsWorld): SavedLists => {
  const last = world.shown.at(-1);
  assert.ok(last, 'No lists were shown');
  return last;
};

const named = (world: ListsWorld, name: string): PlaceList => {
  const list = latest(world).lists.find((shown) => titleOf(shown) === name);
  assert.ok(list, `No list is named ${name}`);
  return list;
};

const placeIn = (list: PlaceList, name: string): SavedPlace => {
  const place = list.places.find((saved) => saved.name === name);
  assert.ok(place, `${titleOf(list)} does not hold ${name}`);
  return place;
};

const opening = (
  world: ListsWorld,
  name: string,
  from: { readonly position?: Coordinates; readonly centre: Coordinates }
): void => {
  const list = named(world, name);
  edited(world, { kind: 'opened', list: list.id });
  world.opened = openedList(list, from);
};

When(
  'the visitor corrects the name of {string} to {string}',
  function theVisitorCorrectsTheName(this: ListsWorld, place: string, name: string) {
    edited(this, { kind: 'corrected', place, name });
  }
);

When('the visitor opens the list {string}', function theVisitorOpens(this: ListsWorld, name: string) {
  edited(this, { kind: 'opened', list: named(this, name).id });
});

When(
  'the visitor {int} m away opens the list {string}',
  function theVisitorAwayOpens(this: ListsWorld, metres: number, name: string) {
    opening(this, name, { position: pointAway(metres), centre: MAP_ORIGIN });
  }
);

When(
  'the visitor opens the list {string} with the map centred {int} m away',
  function theVisitorOpensFromTheCentre(this: ListsWorld, name: string, metres: number) {
    opening(this, name, { centre: pointAway(metres) });
  }
);

When(
  'the visitor renames the list {string} {string}',
  function theVisitorRenames(this: ListsWorld, name: string, typed: string) {
    edited(this, { kind: 'renamed', list: named(this, name).id, name: typed });
  }
);

When(
  'the visitor gives the list {string} the pictogram {string} and the colour {string}',
  function theVisitorRestyles(this: ListsWorld, name: string, icon: string, colour: string) {
    edited(this, { kind: 'restyled', list: named(this, name).id, icon, colour });
  }
);

When(
  'the visitor takes {string} out of the list {string}',
  function theVisitorTakesOut(this: ListsWorld, place: string, name: string) {
    const list = named(this, name);
    edited(this, { kind: 'takenOut', list: list.id, place: placeIn(list, place) });
  }
);

When('the visitor deletes the list {string}', function theVisitorDeletes(this: ListsWorld, name: string) {
  edited(this, { kind: 'deleted', list: named(this, name).id });
});

When(
  /^the visitor (?<change>hides|shows) the list "(?<name>[^"]+)" on the map$/u,
  function theVisitorHides(this: ListsWorld, change: string, name: string) {
    edited(this, { kind: 'hidden', list: named(this, name).id, hidden: change === 'hides' });
  }
);

Then(
  /^the opened list shows "(?<places>[^"]+)" (?<nearest>nearest to the visitor|by distance)$/u,
  function theOpenedListShows(this: ListsWorld, places: string, nearest: string) {
    assert.deepEqual(
      [this.opened?.places.map(({ place }) => place.name).join(', '), this.opened?.nearest],
      [places, nearest === 'by distance' ? 'centre' : 'visitor']
    );
  }
);

Then(
  'the list {string} has the pictogram {string} and the colour {string}',
  function theListHasTheLook(this: ListsWorld, name: string, icon: string, colour: string) {
    const list = named(this, name);
    assert.deepEqual([list.icon, list.colour], [icon, colour]);
  }
);

Then(
  /^the list "(?<name>[^"]+)" (?<state>is hidden|shows) on the map$/u,
  function theListIsHidden(this: ListsWorld, name: string, state: string) {
    assert.equal(named(this, name).hidden ?? false, state === 'is hidden');
  }
);

Then(
  'the visitor is told {string} was taken out of {string}',
  function theVisitorIsToldTakenOut(this: ListsWorld, place: string, name: string) {
    const { told } = latest(this);
    assert.deepEqual(told?.kind === 'takenOut' ? [told.place.name, titleOf(told.list)] : told?.kind, [place, name]);
  }
);

Then('the visitor is told the list {string} was deleted', function theVisitorIsToldDeleted(this: ListsWorld, name: string) {
  const { told } = latest(this);
  assert.equal(told?.kind === 'deleted' ? titleOf(told.list) : told?.kind, name);
});

Then(
  /^the visitor is told "(?<name>[^"]+)" (?<state>no longer shows|shows) on the map$/u,
  function theVisitorIsToldHidden(this: ListsWorld, name: string, state: string) {
    const { told } = latest(this);
    assert.deepEqual(
      [told?.kind, told?.kind === 'hidden' || told?.kind === 'shown' ? titleOf(told.list) : undefined],
      [state === 'shows' ? 'shown' : 'hidden', name]
    );
  }
);

Then('the visitor is told the list was made', function theVisitorIsToldMade(this: ListsWorld) {
  assert.equal(latest(this).told?.kind, 'made');
});
