import { withoutNote } from '../../../domain/notes';
import { isSamePlace, type SavedPlace } from '../../../domain/place-lists';
import type { ShortcutIcon, Shortcuts } from '../../../domain/shortcuts';
import {
  changedOwn,
  type FixedShortcut,
  isFixed,
  isFull,
  ownShortcut,
  type ShortcutNamed,
  shortcutName,
  withFixed,
  withOwn,
  withoutOwn
} from './shortcuts';

type Asked =
  | { readonly kind: 'fixed'; readonly shortcut: FixedShortcut }
  | { readonly kind: 'moved'; readonly id: string }
  | { readonly kind: 'new'; readonly name: string; readonly icon: ShortcutIcon };

type Waiting =
  | Exclude<Asked, { readonly kind: 'moved' }>
  | { readonly kind: 'moved'; readonly id: string; readonly name: string };

type ShortcutTold =
  | { readonly kind: 'type'; readonly shortcut: ShortcutNamed; readonly choose: boolean }
  | { readonly kind: 'set'; readonly shortcut: ShortcutNamed; readonly place: string; readonly undoable: boolean }
  | { readonly kind: 'added'; readonly name: string }
  | { readonly kind: 'taken out'; readonly shortcut: ShortcutNamed }
  | { readonly kind: 'refused' };

type Step = {
  readonly shortcuts: Shortcuts;
  readonly waiting?: Waiting;
  readonly before?: Shortcuts;
  readonly told?: ShortcutTold;
};

const quiet = ({ told: _, ...step }: Step): Step => step;

const undoable = (step: Step, shortcuts: Shortcuts, told: ShortcutTold): Step => ({
  shortcuts,
  before: step.shortcuts,
  told
});

const done = (shortcuts: Shortcuts, told: ShortcutTold): Step => ({ shortcuts, told });

const fixedSet = (step: Step, fixed: FixedShortcut, place: SavedPlace): Step => {
  const kept = step.shortcuts[fixed];
  const shortcuts = withFixed(step.shortcuts, fixed, place);
  const replaced = kept !== undefined && !isSamePlace(place)(kept);
  const told: ShortcutTold = { kind: 'set', shortcut: fixed, place: place.name, undoable: replaced };
  return replaced ? undoable(step, shortcuts, told) : done(shortcuts, told);
};

const ownMoved = (step: Step, id: string, name: string, place: SavedPlace): Step => {
  const shortcuts = changedOwn(step.shortcuts, id, (shortcut) => ({ ...shortcut, place: withoutNote(place) }));
  return undoable(step, shortcuts, { kind: 'set', shortcut: { name }, place: place.name, undoable: true });
};

const ownAdded = (step: Step, typed: string, icon: ShortcutIcon, place: SavedPlace): Step => {
  const name = shortcutName(typed);
  if (name === '' || isFull(step.shortcuts)) {
    return { shortcuts: step.shortcuts };
  }
  return done(withOwn(step.shortcuts, name, icon, place), { kind: 'added', name });
};

const chosenFor = (step: Step, waiting: Waiting, place: SavedPlace): Step => {
  if (waiting.kind === 'fixed') {
    return fixedSet(step, waiting.shortcut, place);
  }
  return waiting.kind === 'moved'
    ? ownMoved(step, waiting.id, waiting.name, place)
    : ownAdded(step, waiting.name, waiting.icon, place);
};

const chosen = (step: Step, place: SavedPlace): Step => {
  const { waiting } = step;
  return waiting === undefined || place.kind === 'district' ? quiet(step) : chosenFor(step, waiting, place);
};

const waitingFor = (step: Step, waiting: Waiting, told: ShortcutTold): Step => ({ shortcuts: step.shortcuts, waiting, told });

const asked = (step: Step, waiting: Asked): Step => {
  if (waiting.kind === 'fixed') {
    return waitingFor(step, waiting, { kind: 'type', shortcut: waiting.shortcut, choose: false });
  }
  if (waiting.kind === 'moved') {
    const own = ownShortcut(step.shortcuts, waiting.id);
    return own === undefined
      ? quiet(step)
      : waitingFor(step, { ...waiting, name: own.name }, { kind: 'type', shortcut: { name: own.name }, choose: false });
  }
  const name = shortcutName(waiting.name);
  return name === '' || isFull(step.shortcuts)
    ? quiet(step)
    : waitingFor(step, { ...waiting, name }, { kind: 'type', shortcut: { name }, choose: true });
};

const touched = (step: Step, fixed: FixedShortcut, place: SavedPlace): Step => {
  const kept = step.shortcuts[fixed];
  return kept !== undefined && isSamePlace(place)(kept)
    ? undoable(step, withFixed(step.shortcuts, fixed, undefined), { kind: 'taken out', shortcut: fixed })
    : fixedSet(step, fixed, place);
};

const changed = (step: Step, id: string, typed: string, icon: ShortcutIcon): Step => ({
  shortcuts: changedOwn(step.shortcuts, id, (shortcut) => ({ ...shortcut, name: shortcutName(typed) || shortcut.name, icon }))
});

const deleted = (step: Step, shortcut: string): Step => {
  if (isFixed(shortcut)) {
    return step.shortcuts[shortcut] === undefined
      ? quiet(step)
      : undoable(step, withFixed(step.shortcuts, shortcut, undefined), { kind: 'taken out', shortcut });
  }
  const own = ownShortcut(step.shortcuts, shortcut);
  return own === undefined
    ? quiet(step)
    : undoable(step, withoutOwn(step.shortcuts, shortcut), { kind: 'taken out', shortcut: { name: own.name } });
};

const abandoned = (step: Step): Step => (step.waiting === undefined ? quiet(step) : { shortcuts: step.shortcuts });

const undone = (step: Step): Step => ({ shortcuts: step.before ?? step.shortcuts });

const refused = ({ shortcuts }: Step): Step => ({ shortcuts, told: { kind: 'refused' } });

const refreshed = ({ waiting }: Step, shortcuts: Shortcuts): Step =>
  waiting === undefined || (waiting.kind === 'moved' && ownShortcut(shortcuts, waiting.id) === undefined)
    ? { shortcuts }
    : { shortcuts, waiting };

export {
  type Asked,
  abandoned,
  asked,
  changed,
  chosen,
  deleted,
  ownAdded,
  refreshed,
  refused,
  type ShortcutTold,
  type Step,
  touched,
  undone,
  type Waiting
};
