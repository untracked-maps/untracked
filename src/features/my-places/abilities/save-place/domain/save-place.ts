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
import { type ListInUse, listsInUse, nextUseIn } from './lists-in-use';
import {
  FAVOURITES,
  FIRST_LISTS,
  holds,
  isSamePlace,
  LIST_COLOURS,
  LIST_PREFIX,
  type PlaceList,
  type PlaceLists,
  type SavedPlace
} from './place-lists';

type ListEdit =
  | { readonly kind: 'touched'; readonly list: string; readonly place: SavedPlace }
  | { readonly kind: 'made'; readonly name: string; readonly place?: SavedPlace }
  | { readonly kind: 'undone' };

type Told = { readonly kind: 'saved'; readonly list: PlaceList } | { readonly kind: 'left' };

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

const LONGEST_NAME = 40;

const NEXT_LIST = 1;

const savedOf = ({ id, name, coordinates: { longitude, latitude } }: SavedPlace): SavedPlace => ({
  id,
  name,
  coordinates: { longitude, latitude }
});

const nameOf = (name: string): string => name.trim().slice(0, LONGEST_NAME).trim();

const sameName = (one: string, other: string): boolean => one.toLocaleLowerCase() === other.toLocaleLowerCase();

const shownName = (list: PlaceList, favouritesName: string): string => list.name ?? favouritesName;

const numberOf = ({ id }: PlaceList): number => (id === FAVOURITES ? 0 : Number(id.slice(LIST_PREFIX.length)));

const newList = (lists: PlaceLists, name: string): PlaceList => ({
  id: `${LIST_PREFIX}${Math.max(...lists.map(numberOf)) + NEXT_LIST}`,
  name,
  icon: 'star',
  colour: String(LIST_COLOURS[lists.length % LIST_COLOURS.length]),
  places: [],
  used: nextUseIn(lists)
});

const withPlace = (lists: PlaceLists, list: PlaceList, place: SavedPlace, today: string): PlaceList => ({
  ...list,
  places: [savedOf(place), ...list.places],
  used: nextUseIn(lists),
  addedOn: today
});

const withoutPlace = (list: PlaceList, place: SavedPlace): PlaceList => ({
  ...list,
  places: list.places.filter((saved) => !isSamePlace(place)(saved))
});

const changedList = (lists: PlaceLists, changed: PlaceList): PlaceLists =>
  lists.map((list) => (list.id === changed.id ? changed : list));

const touched = (lists: PlaceLists, list: PlaceList, place: SavedPlace, today: string): Edited => {
  if (!holds(place)(list)) {
    const saved = withPlace(lists, list, place, today);
    return { lists: changedList(lists, saved), told: { kind: 'saved', list: saved } };
  }
  const left = changedList(lists, withoutPlace(list, place));
  return left.some(holds(place)) ? { lists: left } : { lists: left, told: { kind: 'left' } };
};

const listNamed = (lists: PlaceLists, name: string, favouritesName: string): PlaceList =>
  lists.find((list) => sameName(shownName(list, favouritesName), name)) ?? newList(lists, name);

type Making = Extract<ListEdit, { readonly kind: 'made' }>;

const made = (lists: PlaceLists, { name: typed, place }: Making, favouritesName: string, today: string): Edited => {
  const name = nameOf(typed);
  if (name === '') {
    return { lists };
  }
  const list = listNamed(lists, name, favouritesName);
  const all = lists.includes(list) ? lists : [...lists, list];
  return place === undefined || holds(place)(list) ? { lists: all } : touched(all, list, place, today);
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
