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
import { FAVOURITES, FIRST_LISTS, type PlaceLists, type SavedPlace, type SharedList } from '../../../domain/place-lists';
import type { TransferredList } from '../../../domain/transfer';
import { type ChangeTold, changed, type ListChange, type ListRemoval, type RemovalTold, removed } from './list-changes';
import { corrected, type PlaceCorrection } from './list-corrections';
import { type ReceivingTold, received } from './list-receivings';
import { made, type SavingTold, touched } from './list-savings';
import { type TransferTold, transferred } from './list-transfers';
import { type ListInUse, listsInUse } from './lists-in-use';

type ListEdit =
  | { readonly kind: 'touched'; readonly list: string; readonly place: SavedPlace }
  | { readonly kind: 'made'; readonly name: string; readonly place?: SavedPlace }
  | { readonly kind: 'undone' }
  | { readonly kind: 'received'; readonly list: SharedList }
  | { readonly kind: 'transferred'; readonly lists: readonly TransferredList[]; readonly shortcuts: boolean }
  | ListChange
  | ListRemoval
  | PlaceCorrection;

type Told = SavingTold | RemovalTold | ChangeTold | ReceivingTold | TransferTold;

type Edited = {
  readonly lists: PlaceLists;
  readonly told?: Told;
};

type SavedLists = Edited & {
  readonly inUse: readonly ListInUse[];
};

type StoredLists = () => Observable<PlaceLists>;

type StoreLists = (lists: PlaceLists) => Observable<void>;

type SavePlacePorts = {
  readonly storedLists: StoredLists;
  readonly storeLists: StoreLists;
  readonly favouritesName: string;
  readonly sharedName: (name: string) => string;
  readonly today: () => string;
};

type Naming = Pick<SavePlacePorts, 'favouritesName' | 'sharedName'>;

type SavePlaceInputs = {
  readonly edits: Observable<ListEdit>;
};

type Kept = Edited & {
  readonly before: PlaceLists | undefined;
};

type Dated = {
  readonly edit: ListEdit;
  readonly today: string;
};

type Undoable = Exclude<ListEdit, ListChange | PlaceCorrection | { readonly kind: 'undone' }>;

const editedWith =
  ({ favouritesName, sharedName }: Naming, today: string) =>
  (lists: PlaceLists, edit: Undoable): Edited => {
    if (edit.kind === 'transferred') {
      return transferred(lists, edit.lists, edit.shortcuts, { favouritesName, today });
    }
    if (edit.kind === 'received') {
      return received(lists, edit.list, { favouritesName, sharedName, today });
    }
    if (edit.kind === 'made') {
      return made(lists, edit, favouritesName, today);
    }
    if (edit.kind !== 'touched') {
      return removed(lists, edit);
    }
    const list = lists.find(({ id }) => id === edit.list);
    return list === undefined ? { lists } : touched(lists, list, edit.place, today);
  };

const CHANGES: ReadonlySet<ListEdit['kind']> = new Set<ListChange['kind']>(['opened', 'renamed', 'restyled', 'hidden']);

const isChange = (edit: ListEdit): edit is ListChange => CHANGES.has(edit.kind);

const lastingOf = (
  edit: ListChange | PlaceCorrection,
  changing: { readonly favouritesName: string; readonly today: string }
): ((lists: PlaceLists) => Edited) =>
  edit.kind === 'corrected' ? (lists: PlaceLists): Edited => ({ lists: corrected(edit)(lists) }) : changed(edit, changing);

const keptAfter =
  (naming: Naming) =>
  (kept: Kept, { edit, today }: Dated): Kept => {
    const { favouritesName } = naming;
    if (edit.kind === 'undone') {
      return { lists: kept.before ?? kept.lists, before: undefined };
    }
    if (isChange(edit) || edit.kind === 'corrected') {
      const change = lastingOf(edit, { favouritesName, today });
      return { ...change(kept.lists), before: kept.before === undefined ? undefined : change(kept.before).lists };
    }
    return { ...editedWith(naming, today)(kept.lists, edit), before: kept.lists };
  };

const listsFrom = (stored: PlaceLists): PlaceLists =>
  stored.some(({ id }) => id === FAVOURITES) ? stored : [...FIRST_LISTS, ...stored];

const storedWith =
  (storeLists: StoreLists) =>
  (saved: Edited): Observable<Edited> =>
    concat(
      storeLists(saved.lists).pipe(
        catchError(() => EMPTY),
        ignoreElements()
      ),
      of(saved)
    );

const readFrom = (storedLists: StoredLists): Observable<PlaceLists> =>
  defer(storedLists).pipe(
    take(1),
    map(listsFrom),
    catchError(() => of(FIRST_LISTS))
  );

const withoutBefore = ({ lists, told }: Kept): Edited => (told === undefined ? { lists } : { lists, told });

const inUseFrom =
  (today: () => string) =>
  (edited: Edited): SavedLists => ({ ...edited, inUse: listsInUse(edited.lists, today()) });

const savePlace =
  ({ storedLists, storeLists, favouritesName, sharedName, today }: SavePlacePorts) =>
  ({ edits }: SavePlaceInputs): Observable<SavedLists> =>
    readFrom(storedLists).pipe(
      switchMap((stored) =>
        edits.pipe(
          map((edit): Dated => ({ edit, today: today() })),
          scan(keptAfter({ favouritesName, sharedName }), { lists: stored, before: undefined }),
          map(withoutBefore),
          concatMap(storedWith(storeLists)),
          startWith({ lists: stored })
        )
      ),
      map(inUseFrom(today)),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export { type ListEdit, type SavedLists, type StoredLists, type StoreLists, savePlace, type Told };
