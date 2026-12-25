import { concat, EMPTY, firstValueFrom, from, NEVER, type Observable, of, Subject, take, throwError, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../domain/place-lists';
import type { OwnShortcut, Shortcuts } from '../../../domain/shortcuts';
import { type KeptShortcuts, keepShortcuts, type ShortcutEdit, type StoreShortcuts } from './keep-shortcuts';
import type { Waiting } from './shortcut-changes';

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
    keepShortcuts({ storedShortcuts: () => read, storeShortcuts })({ edits: from(edits), elsewhere: EMPTY }).pipe(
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
    const kept = keepShortcuts({ storedShortcuts: () => of(device.kept), storeShortcuts: KEEPS })({
      edits: NEVER,
      elsewhere: EMPTY
    });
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

  it('stay as they were when the device is full', async () => {
    const all = await shown(of(EMPTY_DEVICE), [HOME_AT_ORSAY], () => throwError(() => new Error('full')));
    expect(all.at(-1)).toStrictEqual({ shortcuts: EMPTY_DEVICE, told: { kind: 'refused' } });
  });

  it('can still be asked for when the device is full', async () => {
    const asked: ShortcutEdit = { kind: 'asked', waiting: { kind: 'fixed', shortcut: 'home' } };
    const all = await shown(of(EMPTY_DEVICE), [asked], () => throwError(() => new Error('full')));
    expect(all.at(-1)?.waiting).toStrictEqual({ kind: 'fixed', shortcut: 'home' });
  });
});

const FOOT: OwnShortcut = { id: 'shortcut-1', name: 'Foot', icon: 'sport', place: ORSAY };
const MOVE_FOOT: ShortcutEdit = { kind: 'asked', waiting: { kind: 'moved', id: 'shortcut-1' } };

const waitingAfter = (written: Shortcuts): Waiting | undefined => {
  const device = new Map<string, Shortcuts>([['kept', { own: [FOOT] }]]);
  const elsewhere = new Subject<void>();
  const shownNow: KeptShortcuts[] = [];
  keepShortcuts({ storedShortcuts: () => of(device.get('kept') ?? EMPTY_DEVICE), storeShortcuts: KEEPS })({
    edits: concat(of(MOVE_FOOT), NEVER),
    elsewhere
  }).subscribe((kept) => {
    shownNow.push(kept);
  });
  device.set('kept', written);
  elsewhere.next();
  return shownNow.at(-1)?.waiting;
};

describe('a shortcut waiting for its new address while another tab changes the shortcuts', () => {
  it('still waits when it is still there', () => {
    expect(waitingAfter({ home: ORSAY, own: [FOOT] })).toStrictEqual({ kind: 'moved', id: 'shortcut-1', name: 'Foot' });
  });

  it('waits no more when the other tab deleted it', () => {
    expect(waitingAfter(EMPTY_DEVICE)).toBeUndefined();
  });
});
