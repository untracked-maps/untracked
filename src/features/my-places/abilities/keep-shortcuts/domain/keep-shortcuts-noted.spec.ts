import { EMPTY, from, lastValueFrom, map, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../domain/place-lists';
import type { Shortcuts } from '../../../domain/shortcuts';
import { keepShortcuts, type ShortcutEdit } from './keep-shortcuts';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };
const NOTED: SavedPlace = { ...PALAIS, note: 'Fermé le mardi' };
const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const EXPOS = { id: 'shortcut-1', name: 'Expos', icon: 'leisure' } as const;
const CHOSEN: ShortcutEdit = { kind: 'chosen', place: NOTED };

const shortcutsAfter = (stored: Shortcuts, ...edits: readonly ShortcutEdit[]): Promise<Shortcuts> =>
  lastValueFrom(
    keepShortcuts({ storedShortcuts: () => of(stored), storeShortcuts: () => of(undefined) })({
      edits: from(edits),
      elsewhere: EMPTY
    }).pipe(map(({ shortcuts }) => shortcuts))
  );

describe('a shortcut set on a place that bears a note', () => {
  it('keeps no copy of it in Maison', async () => {
    expect(await shortcutsAfter({ own: [] }, { kind: 'touched', shortcut: 'home', place: NOTED })).toStrictEqual({
      home: PALAIS,
      own: []
    });
  });

  it('keeps no copy of it in a shortcut added', async () => {
    const asked: ShortcutEdit = { kind: 'asked', waiting: { kind: 'new', name: 'Expos', icon: 'leisure' } };
    expect(await shortcutsAfter({ own: [] }, asked, CHOSEN)).toStrictEqual({ own: [{ ...EXPOS, place: PALAIS }] });
  });

  it('keeps no copy of it in a shortcut moved there', async () => {
    const asked: ShortcutEdit = { kind: 'asked', waiting: { kind: 'moved', id: 'shortcut-1' } };
    expect(await shortcutsAfter({ own: [{ ...EXPOS, place: LOUVRE }] }, asked, CHOSEN)).toStrictEqual({
      own: [{ ...EXPOS, place: PALAIS }]
    });
  });
});
