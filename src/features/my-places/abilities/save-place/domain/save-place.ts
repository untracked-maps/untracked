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
  | { readonly kind: 'made'; readonly name: string; readonly place: SavedPlace }
  | { readonly kind: 'undone' };

type Told = { readonly kind: 'saved'; readonly list: PlaceList } | { readonly kind: 'left' };

type SavedLists = {
  readonly lists: PlaceLists;
  readonly told?: Told;
};

type StoredLists = () => Observable<PlaceLists>;

type StoreLists = (lists: PlaceLists) => Observable<void>;

type SavePlacePorts = {
  readonly storedLists: StoredLists;
  readonly storeLists: StoreLists;
  readonly favouritesName: string;
};

type SavePlaceInputs = {
  readonly edits: Observable<ListEdit>;
};

type Kept = SavedLists & {
  readonly before: PlaceLists | undefined;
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
  places: []
});

const withPlace = (list: PlaceList, place: SavedPlace): PlaceList => ({ ...list, places: [savedOf(place), ...list.places] });

const withoutPlace = (list: PlaceList, place: SavedPlace): PlaceList => ({
  ...list,
  places: list.places.filter((saved) => !isSamePlace(place)(saved))
});

const changedList = (lists: PlaceLists, changed: PlaceList): PlaceLists =>
  lists.map((list) => (list.id === changed.id ? changed : list));

const touched = (lists: PlaceLists, list: PlaceList, place: SavedPlace): SavedLists => {
  if (!holds(place)(list)) {
    const saved = withPlace(list, place);
    return { lists: changedList(lists, saved), told: { kind: 'saved', list: saved } };
  }
  const left = changedList(lists, withoutPlace(list, place));
  return left.some(holds(place)) ? { lists: left } : { lists: left, told: { kind: 'left' } };
};

const listNamed = (lists: PlaceLists, name: string, favouritesName: string): PlaceList =>
  lists.find((list) => sameName(shownName(list, favouritesName), name)) ?? newList(lists, name);

const made = (lists: PlaceLists, name: string, place: SavedPlace, favouritesName: string): SavedLists => {
  const list = listNamed(lists, name, favouritesName);
  const all = lists.includes(list) ? lists : [...lists, list];
  return holds(place)(list) ? { lists: all } : touched(all, list, place);
};

const editedWith =
  (favouritesName: string) =>
  (lists: PlaceLists, edit: Exclude<ListEdit, { readonly kind: 'undone' }>): SavedLists => {
    if (edit.kind === 'made') {
      const name = nameOf(edit.name);
      return name === '' ? { lists } : made(lists, name, edit.place, favouritesName);
    }
    const list = lists.find(({ id }) => id === edit.list);
    return list === undefined ? { lists } : touched(lists, list, edit.place);
  };

const keptAfter =
  (favouritesName: string) =>
  (kept: Kept, edit: ListEdit): Kept => {
    if (edit.kind === 'undone') {
      return { lists: kept.before ?? kept.lists, before: undefined };
    }
    return { ...editedWith(favouritesName)(kept.lists, edit), before: kept.lists };
  };

const listsFrom = (stored: PlaceLists): PlaceLists =>
  stored.some(({ id }) => id === FAVOURITES) ? stored : [...FIRST_LISTS, ...stored];

const storedWith =
  (storeLists: StoreLists) =>
  (saved: SavedLists): Observable<SavedLists> =>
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

const withoutBefore = ({ lists, told }: Kept): SavedLists => (told === undefined ? { lists } : { lists, told });

const savePlace =
  ({ storedLists, storeLists, favouritesName }: SavePlacePorts) =>
  ({ edits }: SavePlaceInputs): Observable<SavedLists> =>
    readFrom(storedLists).pipe(
      switchMap((stored) =>
        edits.pipe(
          scan(keptAfter(favouritesName), { lists: stored, before: undefined }),
          map(withoutBefore),
          concatMap(storedWith(storeLists)),
          startWith({ lists: stored })
        )
      ),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export { type ListEdit, type SavedLists, type StoredLists, type StoreLists, savePlace, type Told };
