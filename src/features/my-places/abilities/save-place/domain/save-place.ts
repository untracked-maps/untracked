import { map, type Observable, shareReplay } from 'rxjs';
import { keptInStep } from '../../../domain/kept-in-step';
import { FAVOURITES, FIRST_LISTS, type PlaceLists, type SavedPlace, type SharedList } from '../../../domain/place-lists';
import type { TransferredList } from '../../../domain/transfer';
import { type ChangeTold, changed, type ListChange, type ListRemoval, type RemovalTold, removed } from './list-changes';
import { corrected, type PlaceCorrection } from './list-corrections';
import { noted, type PlaceNoting } from './list-notes';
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
  | PlaceCorrection
  | PlaceNoting;

type RefusalTold = { readonly kind: 'refused'; readonly place: boolean };

type Told = SavingTold | RemovalTold | ChangeTold | ReceivingTold | TransferTold | RefusalTold;

type Edited = {
  readonly lists: PlaceLists;
  readonly told?: Told;
  readonly undoable?: true;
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
  readonly elsewhere: Observable<unknown>;
};

type Kept = Edited & {
  readonly before: PlaceLists | undefined;
};

type Dated = {
  readonly edit: ListEdit;
  readonly today: string;
};

type Lasting = ListChange | PlaceCorrection | PlaceNoting;

type Undoable = Exclude<ListEdit, Lasting | { readonly kind: 'undone' }>;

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

const LASTING: ReadonlySet<ListEdit['kind']> = new Set<Lasting['kind']>([
  'opened',
  'renamed',
  'restyled',
  'hidden',
  'corrected',
  'noted'
]);

const isLasting = (edit: ListEdit): edit is Lasting => LASTING.has(edit.kind);

const lastingOf = (
  edit: Lasting,
  changing: { readonly favouritesName: string; readonly today: string }
): ((lists: PlaceLists) => Edited) => {
  if (edit.kind === 'corrected') {
    return (lists) => ({ lists: corrected(edit)(lists) });
  }
  return edit.kind === 'noted' ? (lists): Edited => ({ lists: noted(edit)(lists) }) : changed(edit, changing);
};

const undoableAfter = (kept: Kept, edited: Edited): Kept => {
  if (edited.told !== undefined) {
    return { ...edited, before: kept.lists };
  }
  return { ...edited, before: edited.lists === kept.lists ? kept.before : undefined };
};

const keptAfter =
  (naming: Naming) =>
  (kept: Kept, { edit, today }: Dated): Kept => {
    const { favouritesName } = naming;
    if (edit.kind === 'undone') {
      return { lists: kept.before ?? kept.lists, before: undefined };
    }
    if (isLasting(edit)) {
      const change = lastingOf(edit, { favouritesName, today });
      return { ...change(kept.lists), before: kept.before === undefined ? undefined : change(kept.before).lists };
    }
    return undoableAfter(kept, editedWith(naming, today)(kept.lists, edit));
  };

const refused = (kept: Kept, edit: ListEdit): Kept => {
  if (edit.kind === 'opened' || edit.kind === 'corrected') {
    return kept;
  }
  const place = edit.kind === 'touched' || (edit.kind === 'made' && edit.place !== undefined);
  return { ...keptFrom(kept.lists), told: { kind: 'refused', place } };
};

const listsFrom = (stored: PlaceLists): PlaceLists =>
  stored.some(({ id }) => id === FAVOURITES) ? stored : [...FIRST_LISTS, ...stored];

const keptFrom = (lists: PlaceLists): Kept => ({ lists, before: undefined });

const withoutBefore = ({ lists, told, before }: Kept): Edited => ({
  lists,
  ...(told === undefined ? {} : { told }),
  ...(before === undefined ? {} : { undoable: true })
});

const inUseFrom =
  (today: () => string) =>
  (edited: Edited): SavedLists => ({ ...edited, inUse: listsInUse(edited.lists, today()) });

const savePlace =
  ({ storedLists, storeLists, favouritesName, sharedName, today }: SavePlacePorts) =>
  ({ edits, elsewhere }: SavePlaceInputs): Observable<SavedLists> =>
    keptInStep<PlaceLists, Kept, ListEdit>(
      {
        stored: storedLists,
        store: storeLists,
        first: keptFrom(FIRST_LISTS),
        keptOf: ({ lists }) => lists,
        refreshed: (_, stored) => keptFrom(listsFrom(stored)),
        edited: (kept, edit) => keptAfter({ favouritesName, sharedName })(kept, { edit, today: today() }),
        refused
      },
      { edits, elsewhere }
    ).pipe(map(withoutBefore), map(inUseFrom(today)), shareReplay({ bufferSize: 1, refCount: true }));

export { type ListEdit, type RefusalTold, type SavedLists, type StoredLists, type StoreLists, savePlace, type Told };
