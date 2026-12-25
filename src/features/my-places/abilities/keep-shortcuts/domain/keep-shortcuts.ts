import { map, type Observable, shareReplay } from 'rxjs';
import { keptInStep } from '../../../domain/kept-in-step';
import type { SavedPlace } from '../../../domain/place-lists';
import type { ShortcutIcon, Shortcuts } from '../../../domain/shortcuts';
import type { SentShortcuts } from '../../../domain/transfer';
import {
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
} from './shortcut-changes';
import { transferredInto } from './shortcut-transfers';
import { type FixedShortcut, NO_SHORTCUT } from './shortcuts';

type ShortcutEdit =
  | { readonly kind: 'asked'; readonly waiting: Asked }
  | { readonly kind: 'chosen'; readonly place: SavedPlace }
  | { readonly kind: 'abandoned' }
  | { readonly kind: 'touched'; readonly shortcut: FixedShortcut; readonly place: SavedPlace }
  | { readonly kind: 'added'; readonly name: string; readonly icon: ShortcutIcon; readonly place: SavedPlace }
  | { readonly kind: 'changed'; readonly id: string; readonly name: string; readonly icon: ShortcutIcon }
  | { readonly kind: 'deleted'; readonly shortcut: string }
  | { readonly kind: 'undone' }
  | { readonly kind: 'transferred'; readonly shortcuts: SentShortcuts };

type KeptShortcuts = {
  readonly shortcuts: Shortcuts;
  readonly waiting?: Waiting;
  readonly told?: ShortcutTold;
  readonly undoable?: true;
};

type StoredShortcuts = () => Observable<Shortcuts>;

type StoreShortcuts = (shortcuts: Shortcuts) => Observable<void>;

type KeepShortcutsPorts = {
  readonly storedShortcuts: StoredShortcuts;
  readonly storeShortcuts: StoreShortcuts;
};

type KeepShortcutsInputs = {
  readonly edits: Observable<ShortcutEdit>;
  readonly elsewhere: Observable<unknown>;
};

const after = (step: Step, edit: ShortcutEdit): Step => {
  switch (edit.kind) {
    case 'asked':
      return asked(step, edit.waiting);
    case 'chosen':
      return chosen(step, edit.place);
    case 'abandoned':
      return abandoned(step);
    case 'touched':
      return touched(step, edit.shortcut, edit.place);
    case 'added':
      return ownAdded(step, edit.name, edit.icon, edit.place);
    case 'changed':
      return changed(step, edit.id, edit.name, edit.icon);
    case 'deleted':
      return deleted(step, edit.shortcut);
    case 'transferred':
      return { shortcuts: transferredInto(step.shortcuts, edit.shortcuts) };
    default:
      return undone(step);
  }
};

const shown = ({ before, ...kept }: Step): KeptShortcuts => (before === undefined ? kept : { ...kept, undoable: true });

const keepShortcuts =
  ({ storedShortcuts, storeShortcuts }: KeepShortcutsPorts) =>
  ({ edits, elsewhere }: KeepShortcutsInputs): Observable<KeptShortcuts> =>
    keptInStep<Shortcuts, Step, ShortcutEdit>(
      {
        stored: storedShortcuts,
        store: storeShortcuts,
        first: { shortcuts: NO_SHORTCUT },
        keptOf: ({ shortcuts }) => shortcuts,
        refreshed,
        edited: after,
        refused
      },
      { edits, elsewhere }
    ).pipe(map(shown), shareReplay({ bufferSize: 1, refCount: true }));

export { type KeptShortcuts, keepShortcuts, type ShortcutEdit, type StoredShortcuts, type StoreShortcuts };
