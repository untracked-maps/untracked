import {
  catchError,
  concat,
  concatMap,
  defer,
  EMPTY,
  ignoreElements,
  map,
  type Observable,
  of,
  scan,
  shareReplay,
  startWith,
  switchMap,
  take
} from 'rxjs';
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
};

type StoredShortcuts = () => Observable<Shortcuts>;

type StoreShortcuts = (shortcuts: Shortcuts) => Observable<void>;

type KeepShortcutsPorts = {
  readonly storedShortcuts: StoredShortcuts;
  readonly storeShortcuts: StoreShortcuts;
};

type KeepShortcutsInputs = {
  readonly edits: Observable<ShortcutEdit>;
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

const shown = ({ before: _, ...kept }: Step): KeptShortcuts => kept;

const storedWith =
  (storeShortcuts: StoreShortcuts) =>
  (kept: KeptShortcuts): Observable<KeptShortcuts> =>
    concat(
      storeShortcuts(kept.shortcuts).pipe(
        catchError(() => EMPTY),
        ignoreElements()
      ),
      of(kept)
    );

const readFrom = (storedShortcuts: StoredShortcuts): Observable<Shortcuts> =>
  defer(storedShortcuts).pipe(
    take(1),
    catchError(() => of(NO_SHORTCUT))
  );

const keepShortcuts =
  ({ storedShortcuts, storeShortcuts }: KeepShortcutsPorts) =>
  ({ edits }: KeepShortcutsInputs): Observable<KeptShortcuts> =>
    readFrom(storedShortcuts).pipe(
      switchMap((stored) =>
        edits.pipe(
          scan(after, { shortcuts: stored }),
          map(shown),
          concatMap(storedWith(storeShortcuts)),
          startWith({ shortcuts: stored })
        )
      ),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export { type KeptShortcuts, keepShortcuts, type ShortcutEdit, type StoredShortcuts, type StoreShortcuts };
