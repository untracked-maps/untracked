import assert from 'node:assert/strict';
import { Then, When, type World } from '@cucumber/cucumber';
import type { Subject } from 'rxjs';
import type { ListIcon, SavedPlace, SharedList } from '../../domain/place-lists';
import type { ListEdit, SavedLists } from './domain/save-place';

type ReceivedWorld = World & {
  shown: readonly SavedLists[];
  visit: { readonly edits: Subject<ListEdit> } | undefined;
};

const GRAND_PALAIS = { longitude: 2.3125, latitude: 48.8661 };

const placeNamed = (name: string): SavedPlace => ({ id: name, name, coordinates: GRAND_PALAIS });

const received = (world: ReceivedWorld, list: SharedList): void => {
  assert.ok(world.visit, 'The visitor is not visiting');
  world.visit.edits.next({ kind: 'received', list });
};

const sharedList = (name: string, places: readonly SavedPlace[], icon: ListIcon = 'star', colour = '#E0862F'): SharedList => ({
  name,
  icon,
  colour,
  places
});

When(
  'the visitor adds the list {string} received with {string}',
  function theVisitorAddsReceived(this: ReceivedWorld, name: string, places: string) {
    received(this, sharedList(name, places.split(', ').map(placeNamed)));
  }
);

When(
  'the visitor adds the list {string} received with no place',
  function theVisitorAddsReceivedEmpty(this: ReceivedWorld, name: string) {
    received(this, sharedList(name, []));
  }
);

When(
  /^the visitor adds the list "(?<name>[^"]+)" received as "(?<icon>heart|flag|star|utensils|cup|bed|tree|bag|ticket|book)" in "(?<colour>[^"]+)"$/u,
  function theVisitorAddsReceivedLook(this: ReceivedWorld, name: string, icon: ListIcon, colour: string) {
    received(this, sharedList(name, [placeNamed('Louvre')], icon, colour));
  }
);

Then('the visitor is told the list {string} was added', function theVisitorIsToldAdded(this: ReceivedWorld, name: string) {
  const { told } = this.shown.at(-1) ?? {};
  assert.equal(told?.kind === 'received' ? told.list.name : told?.kind, name);
});
