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
import { FAVOURITES, FIRST_LISTS, type PlaceLists, type SavedPlace } from '../../../domain/place-lists';
import { made, type SavingTold, touched } from './list-savings';
import { type ListInUse, listsInUse } from './lists-in-use';

type ListEdit =
  | { readonly kind: 'touched'; readonly list: string; readonly place: SavedPlace }
  | { readonly kind: 'made'; readonly name: string; readonly place?: SavedPlace }
  | { readonly kind: 'undone' };

type Told = SavingTold;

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
  readonly today: () => string;
};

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

const editedWith =
  (favouritesName: string, today: string) =>
  (lists: PlaceLists, edit: Exclude<ListEdit, { readonly kind: 'undone' }>): Edited => {
    if (edit.kind === 'made') {
      return made(lists, edit, favouritesName, today);
    }
    const list = lists.find(({ id }) => id === edit.list);
    return list === undefined ? { lists } : touched(lists, list, edit.place, today);
  };

const keptAfter =
  (favouritesName: string) =>
  (kept: Kept, { edit, today }: Dated): Kept => {
    if (edit.kind === 'undone') {
      return { lists: kept.before ?? kept.lists, before: undefined };
    }
    return { ...editedWith(favouritesName, today)(kept.lists, edit), before: kept.lists };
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
  ({ storedLists, storeLists, favouritesName, today }: SavePlacePorts) =>
  ({ edits }: SavePlaceInputs): Observable<SavedLists> =>
    readFrom(storedLists).pipe(
      switchMap((stored) =>
        edits.pipe(
          map((edit): Dated => ({ edit, today: today() })),
          scan(keptAfter(favouritesName), { lists: stored, before: undefined }),
          map(withoutBefore),
          concatMap(storedWith(storeLists)),
          startWith({ lists: stored })
        )
      ),
      map(inUseFrom(today)),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export { type ListEdit, type SavedLists, type StoredLists, type StoreLists, savePlace, type Told };
