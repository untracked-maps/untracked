import { concatMap, map, type Observable, of } from 'rxjs';
import { FAVOURITES, type PlaceList, type PlaceLists, type SavedPlace } from '../../../domain/place-lists';
import type { Shortcuts } from '../../../domain/shortcuts';
import type { SentCategory, SentShortcut, Transfer, TransferredList } from '../../../domain/transfer';
import { type KnownPlaces, knownFor, type LinkedPlace, linkedOf, resolvedIn } from './linked-places';

type LinkedList = Omit<TransferredList, 'places'> & {
  readonly places: readonly LinkedPlace[];
};

type LinkedShortcut = Omit<SentShortcut, 'place'> & {
  readonly place: LinkedPlace;
};

type Categories = { readonly categories?: readonly SentCategory[] };

type TransferLink = {
  readonly lists: readonly LinkedList[];
  readonly home?: LinkedPlace;
  readonly work?: LinkedPlace;
  readonly own: readonly LinkedShortcut[];
} & Categories;

type Kept = {
  readonly lists: PlaceLists;
  readonly shortcuts: Shortcuts;
} & Categories;

type WriteTransfer = (link: TransferLink) => Observable<string>;

type ReadTransfer = () => Observable<TransferLink | undefined>;

type TransferPlacesPorts = {
  readonly knownPlaces: KnownPlaces;
  readonly writeTransfer: WriteTransfer;
  readonly favouritesName: string;
};

type Fixed<P> = { readonly home?: P; readonly work?: P };

const fixedOf = <From, To>(fixed: Fixed<From>, to: (place: From) => To): Fixed<To> => ({
  ...(fixed.home === undefined ? {} : { home: to(fixed.home) }),
  ...(fixed.work === undefined ? {} : { work: to(fixed.work) })
});

const sentCategories = ({ categories }: Categories): Categories => (categories === undefined ? {} : { categories });

const isEmpty = ({ lists, shortcuts }: Kept): boolean =>
  lists.every(({ places }) => places.length === 0) &&
  shortcuts.home === undefined &&
  shortcuts.work === undefined &&
  shortcuts.own.length === 0;

const linkedListOf =
  (linked: (place: SavedPlace) => LinkedPlace, favouritesName: string) =>
  ({ id, name, icon, colour, places }: PlaceList): LinkedList => ({
    name: name ?? favouritesName,
    icon,
    colour,
    places: places.map(linked),
    ...(id === FAVOURITES ? { favourites: true } : {})
  });

const transferLinkOf =
  ({ lists, shortcuts, ...kept }: Kept, favouritesName: string) =>
  (known: readonly SavedPlace[]): TransferLink => {
    const linked = linkedOf(known);
    return {
      lists: lists.map(linkedListOf(linked, favouritesName)),
      ...fixedOf(shortcuts, linked),
      own: shortcuts.own.map(({ name, icon, place }) => ({ name, icon, place: linked(place) })),
      ...sentCategories(kept)
    };
  };

const transferPlaces =
  ({ knownPlaces, writeTransfer, favouritesName }: TransferPlacesPorts) =>
  (kept: Observable<Kept>): Observable<string | undefined> =>
    kept.pipe(
      concatMap((placesKept) =>
        isEmpty(placesKept)
          ? of(undefined)
          : knownPlaces().pipe(map(transferLinkOf(placesKept, favouritesName)), concatMap(writeTransfer))
      )
    );

const placesLinkedIn = ({ lists, home, work, own }: TransferLink): readonly LinkedPlace[] => [
  ...lists.flatMap(({ places }) => places),
  ...[home, work].filter((place) => place !== undefined),
  ...own.map(({ place }) => place)
];

const transferOf =
  ({ lists, own, ...link }: TransferLink) =>
  (known: readonly SavedPlace[]): Transfer => {
    const resolved = resolvedIn(known);
    return {
      lists: lists.map(({ places, ...list }) => ({ ...list, places: places.map(resolved) })),
      shortcuts: {
        ...fixedOf(link, resolved),
        own: own.map(({ place, ...shortcut }) => ({ ...shortcut, place: resolved(place) }))
      },
      ...sentCategories(link)
    };
  };

const transferRead = (link: TransferLink, knownPlaces: KnownPlaces): Observable<Transfer> =>
  knownFor(placesLinkedIn(link), knownPlaces).pipe(map(transferOf(link)));

export {
  isEmpty,
  type Kept,
  type LinkedList,
  type LinkedShortcut,
  placesLinkedIn,
  type ReadTransfer,
  type TransferLink,
  transferOf,
  transferPlaces,
  transferRead,
  type WriteTransfer
};
