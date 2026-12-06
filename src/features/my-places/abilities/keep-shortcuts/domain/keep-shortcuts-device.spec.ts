import { firstValueFrom, from, NEVER, type Observable, of, take, throwError, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../domain/place-lists';
import type { Shortcuts } from '../../../domain/shortcuts';
import { type KeptShortcuts, keepShortcuts, type ShortcutEdit, type StoreShortcuts } from './keep-shortcuts';

const ORSAY: SavedPlace = { id: 'orsay', name: 'Musée d’Orsay', coordinates: { longitude: 2.3266, latitude: 48.86 } };
const EMPTY_DEVICE: Shortcuts = { own: [] };
const AT_ORSAY: Shortcuts = { home: ORSAY, own: [] };
const HOME_AT_ORSAY: ShortcutEdit = { kind: 'touched', shortcut: 'home', place: ORSAY };
const KEEPS: StoreShortcuts = () => of(undefined);

const shown = (
  read: Observable<Shortcuts>,
  edits: readonly ShortcutEdit[],
  storeShortcuts: StoreShortcuts = KEEPS
): Promise<readonly KeptShortcuts[]> =>
  firstValueFrom(
    keepShortcuts({ storedShortcuts: () => read, storeShortcuts })({ edits: from(edits) }).pipe(
      take(edits.length + 1),
      toArray()
    )
  );

describe('the shortcuts read at first', () => {
  it('are those kept on the device', async () => {
    expect((await shown(of(AT_ORSAY), []))[0]).toStrictEqual({ shortcuts: AT_ORSAY });
  });

  it('are none when the device cannot read them', async () => {
    expect(
      (
        await shown(
          throwError(() => new Error('unreadable')),
          []
        )
      )[0]
    ).toStrictEqual({ shortcuts: EMPTY_DEVICE });
  });

  it('are read once', async () => {
    expect(await shown(of(AT_ORSAY, EMPTY_DEVICE), [])).toStrictEqual([{ shortcuts: AT_ORSAY }]);
  });

  it('are read again once nobody follows them', async () => {
    const device = { kept: EMPTY_DEVICE };
    const kept = keepShortcuts({ storedShortcuts: () => of(device.kept), storeShortcuts: KEEPS })({ edits: NEVER });
    await firstValueFrom(kept);
    device.kept = AT_ORSAY;
    expect((await firstValueFrom(kept)).shortcuts).toStrictEqual(AT_ORSAY);
  });
});

describe('the shortcuts kept on the device', () => {
  it('are kept after each change', async () => {
    const kept: Shortcuts[] = [];
    await shown(of(EMPTY_DEVICE), [HOME_AT_ORSAY], (shortcuts) => {
      kept.push(shortcuts);
      return of(undefined);
    });
    expect(kept).toStrictEqual([AT_ORSAY]);
  });

  it('still change when the device cannot keep them', async () => {
    const all = await shown(of(EMPTY_DEVICE), [HOME_AT_ORSAY], () => throwError(() => new Error('full')));
    expect(all.at(-1)?.shortcuts).toStrictEqual(AT_ORSAY);
  });
});
