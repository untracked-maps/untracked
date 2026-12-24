import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Shortcuts } from '../../../../domain/shortcuts';
import type { PlaceStorage } from '../../../../implementation/browser/stored-places';
import { localShortcuts, shortcutsElsewhere } from './local-shortcuts';

const KEY = 'untracked-maps.shortcuts';

type Device = PlaceStorage & { readonly kept: () => string | null };

const deviceWith = (entries: readonly (readonly [string, string])[]): Device => {
  const kept = new Map(entries);
  return {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value): void => {
      kept.set(key, value);
    },
    kept: () => kept.get(KEY) ?? null
  };
};

const deviceKeeping = (text?: string): Device => deviceWith(text === undefined ? [] : [[KEY, text]]);

const storedWith = (value: unknown): Device => deviceKeeping(JSON.stringify(value));

const readFrom = (device: Device): Promise<Shortcuts> => firstValueFrom(localShortcuts(device).storedShortcuts());

const PALAIS = { id: 'node/1', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };

const FOOT = { id: 'shortcut-2', name: 'Foot', icon: 'sport', place: PALAIS } as const;

const SHORTCUTS: Shortcuts = { home: PALAIS, work: PALAIS, own: [FOOT] };

const ownRead = async (own: unknown): Promise<readonly string[]> =>
  (await readFrom(storedWith({ own }))).own.map(({ id }) => id);

describe('the shortcuts kept on this device', () => {
  it('are none on a first visit', async () => {
    expect(await readFrom(deviceKeeping())).toStrictEqual({ own: [] });
  });

  it('are read as an earlier visit kept them', async () => {
    expect(await readFrom(storedWith(SHORTCUTS))).toStrictEqual(SHORTCUTS);
  });

  it('are read when asked, not before', async () => {
    const storage = deviceKeeping();
    const shortcuts$ = localShortcuts(storage).storedShortcuts();
    storage.setItem(KEY, JSON.stringify(SHORTCUTS));
    expect(await firstValueFrom(shortcuts$)).toStrictEqual(SHORTCUTS);
  });

  it('are kept under their own key', async () => {
    const storage = deviceKeeping();
    await firstValueFrom(localShortcuts(storage).storeShortcuts(SHORTCUTS));
    expect(storage.kept()).toBe(JSON.stringify(SHORTCUTS));
  });

  it('are kept only once asked', () => {
    const storage = deviceKeeping();
    localShortcuts(storage).storeShortcuts(SHORTCUTS);
    expect(storage.kept()).toBeNull();
  });
});

describe('the shortcuts kept by another version', () => {
  it('are none when what is kept is not JSON', async () => {
    expect(await readFrom(deviceKeeping('{"own":'))).toStrictEqual({ own: [] });
  });

  it('read Maison without a place as waiting for one', async () => {
    expect(await readFrom(storedWith({ home: { name: 'Grand Palais' }, own: [] }))).toStrictEqual({ own: [] });
  });

  it('read shortcuts of their own that are not a list as none', async () => {
    expect(await ownRead(FOOT)).toStrictEqual([]);
  });

  it('skip a shortcut whose identifier this version does not make', async () => {
    expect(
      await ownRead([
        { ...FOOT, id: 'shortcut-01' },
        { ...FOOT, id: 'my-shortcut-1' },
        { ...FOOT, id: 'shortcut-1x' },
        { ...FOOT, id: 1 }
      ])
    ).toStrictEqual([]);
  });

  it('skip a shortcut given twice', async () => {
    expect(await ownRead([FOOT, { ...FOOT, id: 'shortcut-1' }, FOOT])).toStrictEqual(['shortcut-2', 'shortcut-1']);
  });

  it('skip a shortcut without a name', async () => {
    expect(
      await ownRead([
        { ...FOOT, name: ' ' },
        { ...FOOT, name: 3 }
      ])
    ).toStrictEqual([]);
  });

  it('skip a shortcut with an unknown icon', async () => {
    expect(await ownRead([{ ...FOOT, icon: 'skull' }])).toStrictEqual([]);
  });

  it('skip a shortcut without a place', async () => {
    expect(await ownRead([{ ...FOOT, place: { id: 'node/1' } }])).toStrictEqual([]);
  });

  it('cut a name longer than this version allows', async () => {
    expect((await readFrom(storedWith({ own: [{ ...FOOT, name: `  ${'a'.repeat(31)}` }] }))).own[0]?.name).toBe('a'.repeat(30));
  });
});

describe('the shortcuts kept by another tab', () => {
  it('are told once written', () => {
    const host = new EventTarget();
    const told: unknown[] = [];
    shortcutsElsewhere(host).subscribe((written) => {
      told.push(written);
    });
    host.dispatchEvent(Object.assign(new Event('storage'), { key: 'untracked-maps.shortcuts' }));
    expect(told).toHaveLength(1);
  });
});
