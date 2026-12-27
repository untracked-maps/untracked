import assert from 'node:assert/strict';
import { Then, When, type World } from '@cucumber/cucumber';
import type { Subject } from 'rxjs';
import type { SavedPlace } from '../../domain/place-lists';
import type { ListEdit, SavedLists } from './domain/save-place';

type NotedWorld = World & {
  shown: readonly SavedLists[];
  visit: { readonly edits: Subject<ListEdit> } | undefined;
};

const FAVOURITES_NAME = 'Favoris';

const placeNamed = (name: string): SavedPlace => ({ id: name, name, coordinates: { longitude: 2.3125, latitude: 48.8661 } });

const editing = (world: NotedWorld, edit: ListEdit): void => {
  assert.ok(world.visit, 'The visitor is not visiting');
  world.visit.edits.next(edit);
};

const savedPlace = (world: NotedWorld, name: string, list: string): SavedPlace => {
  const place = world.shown
    .at(-1)
    ?.lists.find((shown) => (shown.name ?? FAVOURITES_NAME) === list)
    ?.places.find((saved) => saved.name === name);
  assert.ok(place, `${list} does not hold ${name}`);
  return place;
};

When('the visitor writes the note {string} on {string}', function writes(this: NotedWorld, note: string, name: string) {
  editing(this, { kind: 'noted', place: placeNamed(name), note });
});

When(
  'the visitor adds a transfer of {string} noted {string} in {string}',
  function addsNoted(this: NotedWorld, name: string, note: string, list: string) {
    const places = [{ ...placeNamed(name), note }];
    editing(this, {
      kind: 'transferred',
      lists: [{ name: list, icon: 'star', colour: '#E0862F', places }],
      shortcuts: false
    });
  }
);

Then(
  '{string} bears the note {string} in {string}',
  function bearsNote(this: NotedWorld, name: string, note: string, list: string) {
    assert.equal(savedPlace(this, name, list).note, note);
  }
);

Then('{string} bears no note in {string}', function bearsNoNote(this: NotedWorld, name: string, list: string) {
  assert.equal(savedPlace(this, name, list).note, undefined);
});
