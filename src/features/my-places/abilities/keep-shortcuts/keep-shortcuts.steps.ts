import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { type Observable, of, Subject, type Subscription, throwError } from 'rxjs';
import type { SavedPlace } from '../../domain/place-lists';
import { SHORTCUT_ICONS, type ShortcutIcon, type Shortcuts } from '../../domain/shortcuts';
import type { SentShortcut, SentShortcuts } from '../../domain/transfer';
import { type KeptShortcuts, keepShortcuts, type ShortcutEdit } from './domain/keep-shortcuts';
import { shortcutsTaken } from './domain/shortcut-transfers';
import type { FixedShortcut } from './domain/shortcuts';

type KeepShortcutsWorld = World & {
  storedShortcuts: Shortcuts;
  shortcutsRead: Observable<Shortcuts> | undefined;
  shortcutsRefused: boolean;
  keptShortcuts: readonly KeptShortcuts[];
  shortcutEdits: Subject<ShortcutEdit> | undefined;
  shortcutsWatched: Subscription | undefined;
  shortcutsElsewhere: Subject<void>;
};

const FIXED_NAMES: ReadonlyMap<string, FixedShortcut> = new Map([
  ['Maison', 'home'],
  ['Travail', 'work']
]);

const SHORTCUT = /^(?<name>.+?)(?: \((?<icon>[a-z]+)\))?: (?<place>.+)$/u;

const CENTRE = { longitude: 2.3125, latitude: 48.8661 };

const placeNamed = (name: string): SavedPlace => ({ id: name, name, coordinates: CENTRE });

const iconOf = (written: string): ShortcutIcon => SHORTCUT_ICONS.find((icon) => icon === written) ?? 'other';

type WrittenShortcut = { readonly name: string; readonly icon: string; readonly place: string };

const writtenShortcut = (item: string): WrittenShortcut => {
  const { name = '', icon = '', place = '' } = SHORTCUT.exec(item)?.groups ?? {};
  return { name, icon, place };
};

const shortcutsOf = (written: string): Shortcuts => {
  const items = written.split(', ').map(writtenShortcut);
  const fixed = (shortcut: FixedShortcut): Partial<Shortcuts> => {
    const item = items.find(({ name }) => FIXED_NAMES.get(name) === shortcut);
    return item === undefined ? {} : { [shortcut]: placeNamed(item.place) };
  };
  return {
    ...fixed('home'),
    ...fixed('work'),
    own: items
      .map(({ name, icon, place }, index) => ({
        id: `shortcut-${index + 1}`,
        name,
        icon: iconOf(icon),
        place: placeNamed(place)
      }))
      .filter(({ name }) => !FIXED_NAMES.has(name))
  };
};

const ownWritten = ({ name, icon, place }: SentShortcut): string => `${name} (${icon}): ${place.name}`;

const writtenOf = (shortcuts: SentShortcuts): string =>
  [
    `Maison: ${shortcuts.home?.name ?? 'none'}`,
    `Travail: ${shortcuts.work?.name ?? 'none'}`,
    ...shortcuts.own.map(ownWritten)
  ].join(', ');

const visiting = (world: KeepShortcutsWorld): Subject<ShortcutEdit> => {
  if (world.shortcutEdits !== undefined) {
    return world.shortcutEdits;
  }
  const edits = new Subject<ShortcutEdit>();
  Object.assign(world, { shortcutEdits: edits, keptShortcuts: [], shortcutsElsewhere: new Subject<void>() });
  world.shortcutsWatched = keepShortcuts({
    storedShortcuts: () => world.shortcutsRead ?? of(world.storedShortcuts),
    storeShortcuts: (shortcuts) => {
      if (world.shortcutsRefused) {
        return throwError(() => new Error('refused'));
      }
      world.storedShortcuts = shortcuts;
      return of(undefined);
    }
  })({ edits, elsewhere: world.shortcutsElsewhere }).subscribe((kept) => {
    world.keptShortcuts = [...world.keptShortcuts, kept];
  });
  return edits;
};

const latest = (world: KeepShortcutsWorld): KeptShortcuts => {
  visiting(world);
  const kept = world.keptShortcuts.at(-1);
  assert.ok(kept !== undefined);
  return kept;
};

const ownNamed = (world: KeepShortcutsWorld, name: string): string =>
  latest(world).shortcuts.own.find((shortcut) => shortcut.name === name)?.id ?? FIXED_NAMES.get(name) ?? name;

const fixedNamed = (name: string): FixedShortcut => FIXED_NAMES.get(name) ?? 'home';

Given('no shortcut on this device', function noShortcut(this: KeepShortcutsWorld) {
  this.storedShortcuts = { own: [] };
});

Given('the shortcuts {string} on this device', function theShortcuts(this: KeepShortcutsWorld, written: string) {
  this.storedShortcuts = shortcutsOf(written);
});

Given('{int} shortcuts of their own on this device', function shortcutsOfTheirOwn(this: KeepShortcutsWorld, count: number) {
  this.storedShortcuts = shortcutsOf(
    Array.from({ length: count }, (_, index) => `Lieu ${index + 1} (other): Lieu ${index + 1}`).join(', ')
  );
});

Given('a device that cannot keep shortcuts', function cannotKeep(this: KeepShortcutsWorld) {
  this.storedShortcuts = { own: [] };
  this.shortcutsRefused = true;
});

Given('a device that cannot read shortcuts', function cannotRead(this: KeepShortcutsWorld) {
  this.shortcutsRead = throwError(() => new Error('unreadable'));
});

When('the visitor asks an address for {string}', function asksAnAddress(this: KeepShortcutsWorld, name: string) {
  visiting(this).next({ kind: 'asked', waiting: { kind: 'fixed', shortcut: fixedNamed(name) } });
});

When('the visitor asks a new address for {string}', function asksNewAddress(this: KeepShortcutsWorld, name: string) {
  visiting(this).next({ kind: 'asked', waiting: { kind: 'moved', id: ownNamed(this, name) } });
});

When(
  'the visitor names a new shortcut {string} with the icon {string}',
  function namesNewShortcut(this: KeepShortcutsWorld, name: string, icon: string) {
    visiting(this).next({ kind: 'asked', waiting: { kind: 'new', name, icon: iconOf(icon) } });
  }
);

When('the visitor picks {string}', function picks(this: KeepShortcutsWorld, name: string) {
  visiting(this).next({ kind: 'chosen', place: placeNamed(name) });
});

When('the visitor picks the district {string}', function picksTheDistrict(this: KeepShortcutsWorld, name: string) {
  visiting(this).next({ kind: 'chosen', place: { ...placeNamed(name), kind: 'district' } });
});

When('the visitor gives up', function givesUp(this: KeepShortcutsWorld) {
  visiting(this).next({ kind: 'abandoned' });
});

When('the visitor touches {string} for {string}', function touchesFor(this: KeepShortcutsWorld, name: string, place: string) {
  visiting(this).next({ kind: 'touched', shortcut: fixedNamed(name), place: placeNamed(place) });
});

When(
  'the visitor adds {string} to the shortcuts as {string} with the icon {string}',
  function addsToTheShortcuts(this: KeepShortcutsWorld, place: string, name: string, icon: string) {
    visiting(this).next({ kind: 'added', name, icon: iconOf(icon), place: placeNamed(place) });
  }
);

When(
  'the visitor changes {string} into {string} with the icon {string}',
  function changesInto(this: KeepShortcutsWorld, former: string, name: string, icon: string) {
    visiting(this).next({ kind: 'changed', id: ownNamed(this, former), name, icon: iconOf(icon) });
  }
);

When('the visitor deletes {string}', function deletes(this: KeepShortcutsWorld, name: string) {
  visiting(this).next({ kind: 'deleted', shortcut: ownNamed(this, name) });
});

When('the visitor undoes the last shortcut change', function undoes(this: KeepShortcutsWorld) {
  visiting(this).next({ kind: 'undone' });
});

Then('the shortcuts are {string}', function theShortcutsAre(this: KeepShortcutsWorld, written: string) {
  assert.equal(writtenOf(latest(this).shortcuts), written);
});

Then('the shortcuts kept on this device are {string}', function theShortcutsKept(this: KeepShortcutsWorld, written: string) {
  assert.equal(writtenOf(this.storedShortcuts), written);
});

Then('the visitor has {int} shortcuts of their own', function hasShortcuts(this: KeepShortcutsWorld, count: number) {
  assert.equal(latest(this).shortcuts.own.length, count);
});

When('the visitor adds the shortcuts {string} received', function addsReceived(this: KeepShortcutsWorld, written: string) {
  visiting(this).next({ kind: 'transferred', shortcuts: shortcutsOf(written) });
});

Then(
  'the shortcuts {string} received would add {string}',
  function theShortcutsWouldAdd(this: KeepShortcutsWorld, received: string, written: string) {
    assert.equal(writtenOf(shortcutsTaken(latest(this).shortcuts, shortcutsOf(received))), written);
  }
);
