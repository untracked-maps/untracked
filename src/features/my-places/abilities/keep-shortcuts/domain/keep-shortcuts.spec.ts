import { concat, EMPTY, NEVER, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../domain/place-lists';
import type { OwnShortcut, Shortcuts } from '../../../domain/shortcuts';
import { type KeptShortcuts, keepShortcuts, type ShortcutEdit } from './keep-shortcuts';

const placeAt = (id: string, name: string, latitude = 48.8661): SavedPlace => ({
  id,
  name,
  coordinates: { longitude: 2.3125, latitude }
});

const PALAIS = placeAt('palais', 'Grand Palais');
const PANTHEON = placeAt('pantheon', 'Panthéon', 48.8462);
const PARIS_8 = { ...placeAt('paris-8', 'Paris 8e', 48.875), kind: 'district' };
const FOOT: OwnShortcut = { id: 'shortcut-3', name: 'Foot', icon: 'sport', place: PALAIS };
const NONE: Shortcuts = { own: [] };

const lastAfter = (stored: Shortcuts, edits: readonly ShortcutEdit[]): KeptShortcuts | undefined => {
  const shown: KeptShortcuts[] = [];
  keepShortcuts({ storedShortcuts: () => of(stored), storeShortcuts: () => of(undefined) })({
    edits: concat(of(...edits), NEVER),
    elsewhere: EMPTY
  }).subscribe((kept) => {
    shown.push(kept);
  });
  return shown.at(-1);
};

const shortcutsAfter = (stored: Shortcuts, edits: readonly ShortcutEdit[]): Shortcuts | undefined =>
  lastAfter(stored, edits)?.shortcuts;

const askHome: ShortcutEdit = { kind: 'asked', waiting: { kind: 'fixed', shortcut: 'home' } };
const choose = (place: SavedPlace): ShortcutEdit => ({ kind: 'chosen', place });
const touchHome = (place: SavedPlace): ShortcutEdit => ({ kind: 'touched', shortcut: 'home', place });
const remove = (shortcut: string): ShortcutEdit => ({ kind: 'deleted', shortcut });
const UNDO: ShortcutEdit = { kind: 'undone' };
const GIVE_UP: ShortcutEdit = { kind: 'abandoned' };

describe('asking an address for Maison', () => {
  it('tells the visitor to type it', () => {
    expect(lastAfter(NONE, [askHome])?.told).toStrictEqual({ kind: 'type', shortcut: 'home', choose: false });
  });

  it('gives Maison the place chosen next', () => {
    expect(shortcutsAfter(NONE, [askHome, choose(PALAIS)])).toStrictEqual({ home: PALAIS, own: [] });
  });

  it('tells the place Maison takes', () => {
    expect(lastAfter(NONE, [askHome, choose(PALAIS)])?.told).toStrictEqual({
      kind: 'set',
      shortcut: 'home',
      place: 'Grand Palais',
      undoable: false
    });
  });

  it('lets the visitor undo a replaced Maison', () => {
    expect(lastAfter({ home: PANTHEON, own: [] }, [askHome, choose(PALAIS)])?.told).toStrictEqual({
      kind: 'set',
      shortcut: 'home',
      place: 'Grand Palais',
      undoable: true
    });
  });

  it('keeps nothing to undo when Maison takes the same place again', () => {
    expect(shortcutsAfter({ home: PANTHEON, own: [] }, [askHome, choose(PANTHEON), UNDO])).toStrictEqual({
      home: PANTHEON,
      own: []
    });
  });

  it('waits on through a district', () => {
    expect(shortcutsAfter(NONE, [askHome, choose(PARIS_8), choose(PALAIS)])).toStrictEqual({ home: PALAIS, own: [] });
  });

  it('waits until the place is chosen', () => {
    expect(lastAfter(NONE, [askHome])?.waiting).toStrictEqual({ kind: 'fixed', shortcut: 'home' });
  });

  it('waits no more once the place is chosen', () => {
    expect(lastAfter(NONE, [askHome, choose(PALAIS)])?.waiting).toBeUndefined();
  });

  it('waits no more once the visitor gives up', () => {
    expect(shortcutsAfter(NONE, [askHome, GIVE_UP, choose(PALAIS)])).toStrictEqual(NONE);
  });
});

describe('giving up without waiting', () => {
  it('keeps the last change to undo', () => {
    expect(shortcutsAfter({ own: [FOOT] }, [remove('shortcut-3'), GIVE_UP, UNDO])).toStrictEqual({ own: [FOOT] });
  });
});

describe('a place chosen without asking', () => {
  it('changes no shortcut', () => {
    expect(shortcutsAfter(NONE, [choose(PALAIS)])).toStrictEqual(NONE);
  });

  it('tells nothing', () => {
    expect(lastAfter(NONE, [choose(PALAIS)])?.told).toBeUndefined();
  });

  it('keeps the last change to undo', () => {
    expect(shortcutsAfter({ own: [FOOT] }, [remove('shortcut-3'), choose(PALAIS), UNDO])).toStrictEqual({ own: [FOOT] });
  });
});

describe('touching Maison on a place', () => {
  it('makes the place Maison', () => {
    expect(shortcutsAfter(NONE, [touchHome(PALAIS)])).toStrictEqual({ home: PALAIS, own: [] });
  });

  it('keeps only what names and places the place', () => {
    const richer = { ...PALAIS, phone: '+33 1 44 13 17 17' };
    expect(shortcutsAfter(NONE, [touchHome(richer)])).toStrictEqual({ home: PALAIS, own: [] });
  });

  it('takes Maison out when the place is Maison', () => {
    expect(shortcutsAfter({ home: PALAIS, work: PALAIS, own: [] }, [touchHome(PALAIS)])).toStrictEqual({
      work: PALAIS,
      own: []
    });
  });

  it('tells Maison was taken out', () => {
    expect(lastAfter({ home: PALAIS, own: [] }, [touchHome(PALAIS)])?.told).toStrictEqual({
      kind: 'taken out',
      shortcut: 'home'
    });
  });

  it('brings Maison back when undone', () => {
    expect(shortcutsAfter({ home: PALAIS, own: [] }, [touchHome(PALAIS), UNDO])).toStrictEqual({ home: PALAIS, own: [] });
  });

  it('brings a replaced Maison back when undone', () => {
    expect(shortcutsAfter({ home: PALAIS, own: [] }, [touchHome(PANTHEON), UNDO])).toStrictEqual({ home: PALAIS, own: [] });
  });

  it('leaves Travail as it is', () => {
    expect(shortcutsAfter({ work: PANTHEON, own: [] }, [touchHome(PALAIS)])).toStrictEqual({
      work: PANTHEON,
      home: PALAIS,
      own: []
    });
  });
});

describe('taking Maison or Travail out', () => {
  it('leaves Maison waiting for an address', () => {
    expect(shortcutsAfter({ home: PALAIS, own: [] }, [remove('home')])).toStrictEqual(NONE);
  });

  it('leaves Travail waiting for an address', () => {
    expect(shortcutsAfter({ work: PALAIS, own: [] }, [remove('work')])).toStrictEqual(NONE);
  });

  it('tells Travail was taken out', () => {
    expect(lastAfter({ work: PALAIS, own: [] }, [remove('work')])?.told).toStrictEqual({ kind: 'taken out', shortcut: 'work' });
  });

  it('tells nothing of a Maison without an address', () => {
    expect(lastAfter(NONE, [remove('home')])?.told).toBeUndefined();
  });
});
