import { isSamePlace, type SavedPlace, savedOf } from '../../../domain/place-lists';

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

const FIXED_SHORTCUTS = ['home', 'work'] as const;

type FixedShortcut = (typeof FIXED_SHORTCUTS)[number];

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

type Named = { readonly name: string };

type ShortcutNamed = FixedShortcut | Named;

const NO_SHORTCUT: Shortcuts = { own: [] };

const MOST_OWN_SHORTCUTS = 30;

const LONGEST_NAME = 30;

const OWN_PREFIX = 'shortcut-';

const NEXT_SHORTCUT = 1;

const ICONS_BY_KIND: ReadonlyMap<string | undefined, ShortcutIcon> = new Map([
  ['stadium', 'sport'],
  ['restaurant', 'food'],
  ['pharmacy', 'health'],
  ['townhall', 'paperwork'],
  ['station', 'transport']
]);

const iconFor = (kind: string | undefined): ShortcutIcon => ICONS_BY_KIND.get(kind) ?? 'other';

const shortcutName = (typed: string): string => typed.trim().slice(0, LONGEST_NAME);

const numberOf = ({ id }: OwnShortcut): number => Number(id.slice(OWN_PREFIX.length));

const nextId = (own: readonly OwnShortcut[]): string => `${OWN_PREFIX}${Math.max(0, ...own.map(numberOf)) + NEXT_SHORTCUT}`;

const isFull = ({ own }: Shortcuts): boolean => own.length >= MOST_OWN_SHORTCUTS;

const withFixed = (shortcuts: Shortcuts, fixed: FixedShortcut, place: SavedPlace | undefined): Shortcuts => {
  const { [fixed]: _, ...others } = shortcuts;
  return place === undefined ? others : { ...others, [fixed]: savedOf(place) };
};

const withOwn = (shortcuts: Shortcuts, name: string, icon: ShortcutIcon, place: SavedPlace): Shortcuts => ({
  ...shortcuts,
  own: [...shortcuts.own, { id: nextId(shortcuts.own), name, icon, place: savedOf(place) }]
});

const changedOwn = (shortcuts: Shortcuts, id: string, change: (shortcut: OwnShortcut) => OwnShortcut): Shortcuts => ({
  ...shortcuts,
  own: shortcuts.own.map((shortcut) => (shortcut.id === id ? change(shortcut) : shortcut))
});

const withoutOwn = (shortcuts: Shortcuts, id: string): Shortcuts => ({
  ...shortcuts,
  own: shortcuts.own.filter((shortcut) => shortcut.id !== id)
});

const ownShortcut = ({ own }: Shortcuts, id: string): OwnShortcut | undefined => own.find((shortcut) => shortcut.id === id);

const isFixed = (shortcut: string): shortcut is FixedShortcut => shortcut === 'home' || shortcut === 'work';

const fixedHolding = (shortcuts: Shortcuts, place: SavedPlace): readonly ShortcutNamed[] =>
  FIXED_SHORTCUTS.filter((fixed) => {
    const kept = shortcuts[fixed];
    return kept !== undefined && isSamePlace(place)(kept);
  });

const shortcutsHolding = (shortcuts: Shortcuts, place: SavedPlace): readonly ShortcutNamed[] => [
  ...fixedHolding(shortcuts, place),
  ...shortcuts.own.filter((shortcut) => isSamePlace(place)(shortcut.place)).map(({ name }) => ({ name }))
];

export {
  changedOwn,
  FIXED_SHORTCUTS,
  type FixedShortcut,
  iconFor,
  isFixed,
  isFull,
  LONGEST_NAME,
  NO_SHORTCUT,
  type OwnShortcut,
  ownShortcut,
  SHORTCUT_ICONS,
  type ShortcutIcon,
  type ShortcutNamed,
  type Shortcuts,
  shortcutName,
  shortcutsHolding,
  withFixed,
  withOwn,
  withoutOwn
};
