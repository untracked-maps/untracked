import { m } from '#i18n/messages';
import type { SavedPlace } from '../../../../domain/place-lists';
import { type OwnShortcut, SHORTCUT_ICONS, type ShortcutIcon, type Shortcuts } from '../../../../domain/shortcuts';
import type { KeptShortcuts } from '../../domain/keep-shortcuts';
import type { ShortcutTold } from '../../domain/shortcut-changes';
import { FIXED_SHORTCUTS, type FixedShortcut, type ShortcutNamed, shortcutsHolding } from '../../domain/shortcuts';

type Drawn = ShortcutIcon | FixedShortcut;

type RowItem = {
  readonly key: string;
  readonly name: string;
  readonly drawn: Drawn;
  readonly place: SavedPlace | undefined;
  readonly shortcut: FixedShortcut | OwnShortcut;
};

type WindowMode =
  | { readonly kind: 'new' }
  | { readonly kind: 'add'; readonly place: SavedPlace }
  | { readonly kind: 'edit'; readonly shortcut: OwnShortcut };

type ShortcutNotice = {
  readonly text: string;
  readonly undoable: boolean;
};

const FIXED_NAMES: Readonly<Record<FixedShortcut, () => string>> = {
  home: m.shortcuts_home,
  work: m.shortcuts_work
};

const ICON_NAMES: Readonly<Record<ShortcutIcon, () => string>> = {
  sport: m.shortcuts_icon_sport,
  nature: m.shortcuts_icon_nature,
  leisure: m.shortcuts_icon_leisure,
  family: m.shortcuts_icon_family,
  studies: m.shortcuts_icon_studies,
  shopping: m.shortcuts_icon_shopping,
  food: m.shortcuts_icon_food,
  health: m.shortcuts_icon_health,
  transport: m.shortcuts_icon_transport,
  travel: m.shortcuts_icon_travel,
  paperwork: m.shortcuts_icon_paperwork,
  other: m.shortcuts_icon_other
};

const shortcutName = (named: ShortcutNamed): string => (typeof named === 'string' ? FIXED_NAMES[named]() : named.name);

const heldBy = (shortcuts: Shortcuts, fixed: FixedShortcut): string => shortcuts[fixed]?.name ?? m.shortcuts_not_set();

const rowOf = (shortcuts: Shortcuts): readonly RowItem[] => [
  ...FIXED_SHORTCUTS.map(
    (fixed): RowItem => ({
      key: fixed,
      name: shortcutName(fixed),
      drawn: fixed,
      place: shortcuts[fixed],
      shortcut: fixed
    })
  ),
  ...shortcuts.own.map((own): RowItem => ({ key: own.id, name: own.name, drawn: own.icon, place: own.place, shortcut: own }))
];

const iconChoices = (): readonly { readonly value: ShortcutIcon; readonly label: string }[] =>
  SHORTCUT_ICONS.map((value) => ({ value, label: ICON_NAMES[value]() }));

const typedText = (shortcut: ShortcutNamed, choose: boolean): string => {
  if (shortcut === 'home') {
    return m.shortcuts_type_home();
  }
  if (shortcut === 'work') {
    return m.shortcuts_type_work();
  }
  return choose ? m.shortcuts_type_and_choose({ name: shortcut.name }) : m.shortcuts_type_own({ name: shortcut.name });
};

const takenOutText = (shortcut: ShortcutNamed): string => {
  if (shortcut === 'home') {
    return m.shortcuts_home_taken_out();
  }
  return shortcut === 'work' ? m.shortcuts_work_taken_out() : m.shortcuts_taken_out({ name: shortcut.name });
};

const shortcutNotice = (told: ShortcutTold): ShortcutNotice => {
  switch (told.kind) {
    case 'type':
      return { text: typedText(told.shortcut, told.choose), undoable: false };
    case 'set':
      return { text: m.shortcuts_set({ name: shortcutName(told.shortcut), place: told.place }), undoable: told.undoable };
    case 'added':
      return { text: m.shortcuts_added({ name: told.name }), undoable: false };
    case 'refused':
      return { text: m.shortcuts_refused(), undoable: false };
    default:
      return { text: takenOutText(told.shortcut), undoable: true };
  }
};

const shortcutsNamed = (shortcuts: Shortcuts, place: SavedPlace): readonly string[] =>
  shortcutsHolding(shortcuts, place).map((named) => m.shortcuts_named({ name: shortcutName(named) }));

type ShownShortcuts = {
  readonly shortcuts: Shortcuts;
  readonly waiting: boolean;
  readonly named: (place: SavedPlace) => readonly string[];
  readonly undoable?: true;
  readonly told?: ShortcutNotice;
};

const shownShortcuts = ({ shortcuts, waiting, told, ...undoing }: KeptShortcuts): ShownShortcuts => {
  const shown = {
    ...undoing,
    shortcuts,
    waiting: waiting !== undefined,
    named: (place: SavedPlace): readonly string[] => shortcutsNamed(shortcuts, place)
  };
  return told === undefined ? shown : { ...shown, told: shortcutNotice(told) };
};

export {
  type Drawn,
  heldBy,
  iconChoices,
  type RowItem,
  rowOf,
  type ShortcutNotice,
  type ShownShortcuts,
  shortcutName,
  shortcutNotice,
  shortcutsNamed,
  shownShortcuts,
  type WindowMode
};
