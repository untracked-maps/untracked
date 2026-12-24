import { defer, type Observable, of } from 'rxjs';
import type { SavedPlace } from '../../../../domain/place-lists';
import { type OwnShortcut, SHORTCUT_ICONS, type ShortcutIcon, type Shortcuts } from '../../../../domain/shortcuts';
import {
  fieldsOf,
  type PlaceStorage,
  parsed,
  placeOf,
  writtenElsewhere
} from '../../../../implementation/browser/stored-places';
import type { StoredShortcuts, StoreShortcuts } from '../../domain/keep-shortcuts';
import { type FixedShortcut, shortcutName } from '../../domain/shortcuts';

const SHORTCUTS_KEY = 'untracked-maps.shortcuts';

const OWN_ID = /^shortcut-[1-9][0-9]*$/u;

const ICONS: ReadonlySet<unknown> = new Set<ShortcutIcon>(SHORTCUT_ICONS);

type LocalShortcuts = {
  readonly storedShortcuts: StoredShortcuts;
  readonly storeShortcuts: StoreShortcuts;
};

const isIcon = (value: unknown): value is ShortcutIcon => ICONS.has(value);

const fixedOf = (shortcut: FixedShortcut, value: unknown): Partial<Record<FixedShortcut, SavedPlace>> => {
  const [place] = placeOf(value);
  return place === undefined ? {} : { [shortcut]: place };
};

const ownOf = (value: unknown): readonly OwnShortcut[] => {
  const { id, name, icon, place } = fieldsOf(value);
  const [read] = placeOf(place);
  const named = typeof name === 'string' ? shortcutName(name) : '';
  return typeof id === 'string' && OWN_ID.test(id) && named !== '' && isIcon(icon) && read !== undefined
    ? [{ id, name: named, icon, place: read }]
    : [];
};

const isFirstOf = (shortcut: OwnShortcut, index: number, all: readonly OwnShortcut[]): boolean =>
  all.findIndex(({ id }) => id === shortcut.id) === index;

const shortcutsIn = (text: string | null): Shortcuts => {
  const { home, work, own } = fieldsOf(parsed(text));
  return {
    ...fixedOf('home', home),
    ...fixedOf('work', work),
    own: Array.isArray(own) ? own.flatMap(ownOf).filter(isFirstOf) : []
  };
};

const localShortcuts = (storage: PlaceStorage): LocalShortcuts => ({
  storedShortcuts: (): Observable<Shortcuts> => defer(() => of(shortcutsIn(storage.getItem(SHORTCUTS_KEY)))),
  storeShortcuts: (shortcuts): Observable<void> =>
    defer(() => {
      storage.setItem(SHORTCUTS_KEY, JSON.stringify(shortcuts));
      return of(undefined);
    })
});

const shortcutsElsewhere = (host: EventTarget): Observable<unknown> => writtenElsewhere(host, SHORTCUTS_KEY);

export { localShortcuts, shortcutsElsewhere };
