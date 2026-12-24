import { EMPTY, from, lastValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../domain/place-lists';
import type { OwnShortcut, Shortcuts } from '../../../domain/shortcuts';
import type { SentShortcuts } from '../../../domain/transfer';
import { type KeptShortcuts, keepShortcuts } from './keep-shortcuts';
import { shortcutsTaken } from './shortcut-transfers';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };
const PANTHEON: SavedPlace = { id: 'pantheon', name: 'Panthéon', coordinates: { longitude: 2.3464, latitude: 48.8462 } };
const FOOT: OwnShortcut = { id: 'shortcut-4', name: 'Foot', icon: 'sport', place: PALAIS };
const FULL: Shortcuts = {
  own: [...new Array(30).keys()].map(
    (index): OwnShortcut => ({ id: `shortcut-${index + 10}`, name: `Lieu ${index}`, icon: 'other', place: PANTHEON })
  )
};

const lastAfter = (stored: Shortcuts, sent: SentShortcuts): Promise<KeptShortcuts> =>
  lastValueFrom(
    keepShortcuts({ storedShortcuts: () => from([stored]), storeShortcuts: () => from([undefined]) })({
      edits: from([{ kind: 'transferred', shortcuts: sent } as const]),
      elsewhere: EMPTY
    })
  );

describe('the shortcuts of a transfer', () => {
  it('set Maison and Travail where they are not set', async () => {
    expect((await lastAfter({ own: [] }, { home: PALAIS, work: PANTHEON, own: [] })).shortcuts).toStrictEqual({
      home: PALAIS,
      work: PANTHEON,
      own: []
    });
  });

  it('keep Maison of this device', async () => {
    expect((await lastAfter({ home: PANTHEON, own: [] }, { home: PALAIS, own: [] })).shortcuts).toStrictEqual({
      home: PANTHEON,
      own: []
    });
  });

  it('add a shortcut of their own after those of this device, named without spaces around', async () => {
    expect(
      (await lastAfter({ own: [FOOT] }, { own: [{ name: ' Salle ', icon: 'leisure', place: PANTHEON }] })).shortcuts
    ).toStrictEqual({ own: [FOOT, { id: 'shortcut-5', name: 'Salle', icon: 'leisure', place: PANTHEON }] });
  });

  it('keep a shortcut of their own whose name is already taken, whatever its case', async () => {
    expect(
      (await lastAfter({ own: [FOOT] }, { own: [{ name: 'FOOT', icon: 'nature', place: PANTHEON }] })).shortcuts
    ).toStrictEqual({ own: [FOOT] });
  });

  it('stop at 30 shortcuts of their own', async () => {
    expect((await lastAfter(FULL, { own: [{ name: 'Salle', icon: 'leisure', place: PALAIS }] })).shortcuts.own).toHaveLength(
      30
    );
  });

  it('tell nothing', async () => {
    expect((await lastAfter({ own: [] }, { home: PALAIS, own: [] })).told).toBeUndefined();
  });
});

describe('the shortcuts a transfer would add', () => {
  it('are those not set on this device', () => {
    expect(
      shortcutsTaken(
        { home: PANTHEON, own: [FOOT] },
        {
          home: PALAIS,
          work: PALAIS,
          own: [
            { name: 'Foot', icon: 'sport', place: PANTHEON },
            { name: 'Salle', icon: 'leisure', place: PALAIS }
          ]
        }
      )
    ).toStrictEqual({ work: PALAIS, own: [{ name: 'Salle', icon: 'leisure', place: PALAIS }] });
  });

  it('are Maison when only Maison is missing', () => {
    expect(shortcutsTaken({ work: PANTHEON, own: [] }, { home: PALAIS, own: [] })).toStrictEqual({ home: PALAIS, own: [] });
  });

  it('are none when neither device has Maison or Travail', () => {
    expect(shortcutsTaken({ own: [] }, { own: [] })).toStrictEqual({ own: [] });
  });

  it('are none when the transfer holds what this device has', () => {
    expect(shortcutsTaken({ home: PANTHEON, work: PALAIS, own: [FOOT] }, { home: PALAIS, own: [FOOT] })).toStrictEqual({
      own: []
    });
  });
});
