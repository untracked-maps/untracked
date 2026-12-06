import type { SavedPlace } from './place-lists';

const SHORTCUT_ICONS = [
  'sport',
  'nature',
  'leisure',
  'family',
  'studies',
  'shopping',
  'food',
  'health',
  'transport',
  'travel',
  'paperwork',
  'other'
] as const;

type ShortcutIcon = (typeof SHORTCUT_ICONS)[number];

type OwnShortcut = {
  readonly id: string;
  readonly name: string;
  readonly icon: ShortcutIcon;
  readonly place: SavedPlace;
};

type Shortcuts = {
  readonly home?: SavedPlace;
  readonly work?: SavedPlace;
  readonly own: readonly OwnShortcut[];
};

export { type OwnShortcut, SHORTCUT_ICONS, type ShortcutIcon, type Shortcuts };
