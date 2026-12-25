import { EMPTY, from, lastValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../domain/place-lists';
import type { OwnShortcut, Shortcuts } from '../../../domain/shortcuts';
import { type KeptShortcuts, keepShortcuts, type ShortcutEdit } from './keep-shortcuts';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };
const PANTHEON: SavedPlace = { id: 'pantheon', name: 'Panthéon', coordinates: { longitude: 2.3464, latitude: 48.8462 } };
const FOOT: OwnShortcut = { id: 'shortcut-3', name: 'Foot', icon: 'sport', place: PALAIS };
const NONE: Shortcuts = { own: [] };
const FULL: Shortcuts = {
  own: [...new Array(30).keys()].map(
    (index): OwnShortcut => ({ id: `shortcut-${index + 10}`, name: 'Lieu', icon: 'other', place: PANTHEON })
  )
};
const OTHER: OwnShortcut = { id: 'shortcut-1', name: '1', icon: 'sport', place: PALAIS };

const lastAfter = (stored: Shortcuts, edits: readonly ShortcutEdit[]): Promise<KeptShortcuts> =>
  lastValueFrom(
    keepShortcuts({ storedShortcuts: () => from([stored]), storeShortcuts: () => from([undefined]) })({
      edits: from(edits),
      elsewhere: EMPTY
    })
  );

const shortcutsAfter = async (stored: Shortcuts, edits: readonly ShortcutEdit[]): Promise<Shortcuts> =>
  (await lastAfter(stored, edits)).shortcuts;

const asking = (name: string): ShortcutEdit => ({ kind: 'asked', waiting: { icon: 'sport', name, kind: 'new' } });
const moving = (id: string): ShortcutEdit => ({ waiting: { id, kind: 'moved' }, kind: 'asked' });
const picking = (place: SavedPlace): ShortcutEdit => ({ place, kind: 'chosen' });
const adding = (name: string, place: SavedPlace): ShortcutEdit => ({ icon: 'leisure', kind: 'added', name, place });
const removing = (shortcut: string): ShortcutEdit => ({ shortcut, kind: 'deleted' });
const UNDOING: ShortcutEdit = { kind: 'undone' };
const RENAMING: ShortcutEdit = { kind: 'changed', id: 'shortcut-1', name: 'Rugby', icon: 'nature' };

describe('a new shortcut of their own', () => {
  it('tells the visitor to type and choose its address', async () => {
    expect((await lastAfter(NONE, [asking(' Foot ')])).told).toStrictEqual({
      kind: 'type',
      shortcut: { name: 'Foot' },
      choose: true
    });
  });

  it('takes the place chosen next', async () => {
    expect(await shortcutsAfter(NONE, [asking('Foot'), picking(PALAIS)])).toStrictEqual({
      own: [{ id: 'shortcut-1', name: 'Foot', icon: 'sport', place: PALAIS }]
    });
  });

  it('tells it was added', async () => {
    expect((await lastAfter(NONE, [asking('Foot'), picking(PALAIS)])).told).toStrictEqual({ kind: 'added', name: 'Foot' });
  });

  it('takes the number after the highest', async () => {
    expect((await shortcutsAfter({ own: [FOOT] }, [asking('Rugby'), picking(PANTHEON)])).own.map(({ id }) => id)).toStrictEqual(
      ['shortcut-3', 'shortcut-4']
    );
  });

  it('keeps 30 characters of its name', async () => {
    expect((await lastAfter(NONE, [asking(`${'a'.repeat(30)}b`)])).waiting).toStrictEqual({
      kind: 'new',
      name: 'a'.repeat(30),
      icon: 'sport'
    });
  });

  it('is not asked without a name', async () => {
    expect(await lastAfter(NONE, [asking('  ')])).toStrictEqual({ shortcuts: NONE });
  });

  it('is not asked beyond 30 shortcuts', async () => {
    expect((await lastAfter(FULL, [asking('Foot')])).waiting).toBeUndefined();
  });
});

describe('a place added to the shortcuts from its sheet', () => {
  it('becomes a shortcut of their own at once', async () => {
    expect(await shortcutsAfter(NONE, [adding('Expos', PALAIS)])).toStrictEqual({
      own: [{ id: 'shortcut-1', name: 'Expos', icon: 'leisure', place: PALAIS }]
    });
  });

  it('needs a name', async () => {
    expect(await shortcutsAfter(NONE, [adding(' ', PALAIS)])).toStrictEqual(NONE);
  });

  it('waits for room under 30 shortcuts', async () => {
    expect(await shortcutsAfter(FULL, [adding('Expos', PALAIS)])).toStrictEqual(FULL);
  });
});

describe('changing a shortcut of their own', () => {
  it('takes a new name and icon', async () => {
    expect(
      await shortcutsAfter({ own: [FOOT] }, [{ kind: 'changed', id: 'shortcut-3', name: 'Rugby', icon: 'nature' }])
    ).toStrictEqual({
      own: [{ ...FOOT, name: 'Rugby', icon: 'nature' }]
    });
  });

  it('keeps its name when the new one is empty', async () => {
    expect(
      await shortcutsAfter({ own: [FOOT] }, [{ kind: 'changed', id: 'shortcut-3', name: ' ', icon: 'nature' }])
    ).toStrictEqual({
      own: [{ ...FOOT, icon: 'nature' }]
    });
  });

  it('leaves the other shortcuts as they are', async () => {
    expect(
      await shortcutsAfter({ own: [FOOT, OTHER] }, [{ kind: 'changed', id: 'shortcut-1', name: 'Rugby', icon: 'nature' }])
    ).toStrictEqual({ own: [FOOT, { ...OTHER, name: 'Rugby', icon: 'nature' }] });
  });

  it('tells the visitor to type its new address', async () => {
    expect((await lastAfter({ own: [FOOT] }, [moving('shortcut-3')])).told).toStrictEqual({
      kind: 'type',
      shortcut: { name: 'Foot' },
      choose: false
    });
  });

  it('takes the new address chosen', async () => {
    expect(await shortcutsAfter({ own: [FOOT] }, [moving('shortcut-3'), picking(PANTHEON)])).toStrictEqual({
      own: [{ ...FOOT, place: PANTHEON }]
    });
  });

  it('tells its new address, which can be undone', async () => {
    expect((await lastAfter({ own: [FOOT] }, [moving('shortcut-3'), picking(PANTHEON)])).told).toStrictEqual({
      kind: 'set',
      shortcut: { name: 'Foot' },
      place: 'Panthéon',
      undoable: true
    });
  });

  it('waits for no address of a shortcut that is gone', async () => {
    expect((await lastAfter({ own: [FOOT] }, [moving('shortcut-9')])).waiting).toBeUndefined();
  });

  it('takes no address once deleted on the way', async () => {
    expect(
      await shortcutsAfter({ own: [FOOT] }, [moving('shortcut-3'), removing('shortcut-3'), UNDOING, picking(PANTHEON)])
    ).toStrictEqual({ own: [FOOT] });
  });
});

describe('deleting a shortcut', () => {
  it('takes a shortcut of their own out', async () => {
    expect(await shortcutsAfter({ own: [FOOT, OTHER] }, [removing('shortcut-3')])).toStrictEqual({ own: [OTHER] });
  });

  it('tells its name, which can be undone', async () => {
    expect((await lastAfter({ own: [FOOT] }, [removing('shortcut-3')])).told).toStrictEqual({
      kind: 'taken out',
      shortcut: { name: 'Foot' }
    });
  });

  it('tells nothing of a shortcut that is gone', async () => {
    expect((await lastAfter({ own: [FOOT] }, [removing('shortcut-9')])).told).toBeUndefined();
  });

  it('is undone', async () => {
    expect(await shortcutsAfter({ own: [FOOT] }, [removing('shortcut-3'), UNDOING])).toStrictEqual({ own: [FOOT] });
  });

  it('is undone only once', async () => {
    expect(
      await shortcutsAfter({ own: [FOOT] }, [removing('shortcut-3'), UNDOING, removing('shortcut-3'), UNDOING, UNDOING])
    ).toStrictEqual({
      own: [FOOT]
    });
  });
});

describe('undoing', () => {
  it('can be done once a shortcut is deleted', async () => {
    expect((await lastAfter({ own: [FOOT, OTHER] }, [removing('shortcut-3')])).undoable).toBe(true);
  });

  it('can no longer be done once another shortcut is changed', async () => {
    expect((await lastAfter({ own: [FOOT, OTHER] }, [removing('shortcut-3'), RENAMING])).undoable).toBeUndefined();
  });

  it('does nothing when nothing changed', async () => {
    expect(await shortcutsAfter({ own: [FOOT] }, [UNDOING])).toStrictEqual({ own: [FOOT] });
  });

  it('does not undo a shortcut added', async () => {
    expect((await shortcutsAfter(NONE, [adding('Expos', PALAIS), UNDOING])).own.length).toBe(1);
  });
});
