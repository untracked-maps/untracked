import assert from 'node:assert/strict';
import { Then, When, type World } from '@cucumber/cucumber';
import type { Subject } from 'rxjs';
import type { ListIcon, SavedPlace } from '../../domain/place-lists';
import type { TransferredList } from '../../domain/transfer';
import type { ListEdit, SavedLists, Told } from './domain/save-place';

type TransferredWorld = World & {
  shown: readonly SavedLists[];
  visit: { readonly edits: Subject<ListEdit> } | undefined;
};

const GRAND_PALAIS = { longitude: 2.3125, latitude: 48.8661 };

const METRES_PER_DEGREE_OF_LATITUDE = 110_540;

const NORTH_PER_METRE = 1 / METRES_PER_DEGREE_OF_LATITUDE;

const AWAY = /^(?<name>.+) (?<metres>\d+) m away$/u;

const WRITTEN_LIST = /^(?<name>[^:]+): (?<places>.+)$/u;

const placeNamed = (written: string): SavedPlace => {
  const { name = written, metres = '0' } = AWAY.exec(written)?.groups ?? {};
  const north = Number(metres);
  return {
    id: `${name} ${north}`,
    name,
    coordinates: { ...GRAND_PALAIS, latitude: GRAND_PALAIS.latitude + north * NORTH_PER_METRE }
  };
};

const listWritten = (written: string): TransferredList => {
  const { name = written, places = '' } = WRITTEN_LIST.exec(written)?.groups ?? {};
  return { name, icon: 'star', colour: '#E0862F', places: places.split(', ').map(placeNamed) };
};

const transferred = (world: TransferredWorld, lists: readonly TransferredList[], shortcuts = false): void => {
  assert.ok(world.visit, 'The visitor is not visiting');
  world.visit.edits.next({ kind: 'transferred', lists, shortcuts });
};

const toldOf = (world: TransferredWorld): Told | undefined => world.shown.at(-1)?.told;

When(
  /^the visitor adds a transfer where "(?<written>[^"]+)"(?<shortcuts>, with shortcuts)?$/u,
  function theVisitorAddsTransfer(this: TransferredWorld, written: string, shortcuts: string | null) {
    transferred(this, written.split('; ').map(listWritten), shortcuts !== null);
  }
);

When(
  /^the visitor adds a transfer of the list "(?<name>[^"]+)" as "(?<icon>heart|flag|star|utensils|cup|bed|tree|bag|ticket|book)" in "(?<colour>[^"]+)"$/u,
  function theVisitorAddsTransferLook(this: TransferredWorld, name: string, icon: ListIcon, colour: string) {
    transferred(this, [{ name, icon, colour, places: [placeNamed('Louvre')] }]);
  }
);

When(
  'the visitor adds a transfer whose Favoris, named {string}, hold {string}',
  function theVisitorAddsTransferFavourites(this: TransferredWorld, name: string, places: string) {
    transferred(this, [{ ...listWritten(`${name}: ${places}`), favourites: true }]);
  }
);

Then('the visitor is told {int} place(s) was/were added', function toldAdded(this: TransferredWorld, places: number) {
  assert.deepEqual(toldOf(this), { kind: 'transferred', places, updated: true });
});

Then('the visitor is told their places were updated', function toldUpdated(this: TransferredWorld) {
  assert.deepEqual(toldOf(this), { kind: 'transferred', places: 0, updated: true });
});

Then('the visitor is told everything was already there', function toldAlreadyThere(this: TransferredWorld) {
  assert.deepEqual(toldOf(this), { kind: 'transferred', places: 0, updated: false });
});
