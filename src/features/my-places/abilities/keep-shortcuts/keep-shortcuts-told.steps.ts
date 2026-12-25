import assert from 'node:assert/strict';
import { type DataTable, Then, type World } from '@cucumber/cucumber';
import type { KeptShortcuts } from './domain/keep-shortcuts';
import type { ShortcutTold } from './domain/shortcut-changes';
import { iconFor, type ShortcutNamed } from './domain/shortcuts';

type ToldWorld = World & {
  keptShortcuts: readonly KeptShortcuts[];
};

const FIXED_NAMES: ReadonlyMap<string, ShortcutNamed> = new Map([
  ['Maison', 'home'],
  ['Travail', 'work']
]);

const namedOf = (name: string): ShortcutNamed => FIXED_NAMES.get(name) ?? { name };

const toldOf = (world: ToldWorld): ShortcutTold | undefined => world.keptShortcuts.at(-1)?.told;

Then('the visitor is told {string} is {string}', function toldIs(this: ToldWorld, name: string, place: string) {
  assert.deepEqual(toldOf(this), { kind: 'set', shortcut: namedOf(name), place, undoable: false });
});

Then(
  'the visitor is told {string} is {string}, and can undo it',
  function toldIsUndoable(this: ToldWorld, name: string, place: string) {
    assert.deepEqual(toldOf(this), { kind: 'set', shortcut: namedOf(name), place, undoable: true });
  }
);

Then('the visitor is told to type the address of {string}', function toldToType(this: ToldWorld, name: string) {
  assert.deepEqual(toldOf(this), { kind: 'type', shortcut: namedOf(name), choose: false });
});

Then(
  'the visitor is told to type and choose the address of {string}',
  function toldToTypeAndChoose(this: ToldWorld, name: string) {
    assert.deepEqual(toldOf(this), { kind: 'type', shortcut: namedOf(name), choose: true });
  }
);

Then('the visitor is told {string} was added', function toldAdded(this: ToldWorld, name: string) {
  assert.deepEqual(toldOf(this), { kind: 'added', name });
});

Then('the visitor is told {string} was taken out, and can undo it', function toldTakenOut(this: ToldWorld, name: string) {
  assert.deepEqual(toldOf(this), { kind: 'taken out', shortcut: namedOf(name) });
});

Then('the last shortcut change can be undone', function canBeUndone(this: ToldWorld) {
  assert.equal(this.keptShortcuts.at(-1)?.undoable, true);
});

Then('no shortcut change can be undone', function cannotBeUndone(this: ToldWorld) {
  assert.equal(this.keptShortcuts.at(-1)?.undoable, undefined);
});

Then('the visitor is told the shortcut could not be saved', function toldRefused(this: ToldWorld) {
  assert.deepEqual(toldOf(this), { kind: 'refused' });
});

Then('the icons proposed for these types are', function theIconsProposed(this: ToldWorld, table: DataTable) {
  const rows = table.hashes();
  assert.deepEqual(
    rows.map(({ type = '' }) => iconFor(type === '' ? undefined : type)),
    rows.map(({ icon }) => icon)
  );
});
