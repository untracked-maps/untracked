import { catchError, concatMap, map, type Observable, of } from 'rxjs';
import { type SavedPlace, type SharedList, savedOf } from '../../../domain/place-lists';

type PlaceByIdentifier = { readonly id: string };

type LinkedPlace = SavedPlace | PlaceByIdentifier;

type ListLink = Omit<SharedList, 'places'> & {
  readonly places: readonly LinkedPlace[];
};

type Received = { readonly kind: 'none' | 'incomplete' } | { readonly kind: 'received'; readonly list: SharedList };

type KnownPlaces = () => Observable<readonly SavedPlace[]>;

type WriteLink = (link: ListLink) => Observable<string>;

type ReadLink = () => Observable<ListLink | undefined>;

type ShareListPorts = {
  readonly knownPlaces: KnownPlaces;
  readonly writeLink: WriteLink;
};

type ReceiveListPorts = {
  readonly knownPlaces: KnownPlaces;
  readonly readLink: ReadLink;
};

const isWhole = (place: LinkedPlace): place is SavedPlace => 'coordinates' in place;

const linkedOf =
  (known: readonly SavedPlace[]) =>
  (place: SavedPlace): LinkedPlace =>
    known.some(({ id }) => id === place.id) ? { id: place.id } : savedOf(place);

const linkOf =
  ({ name, icon, colour, places }: SharedList) =>
  (known: readonly SavedPlace[]): ListLink => ({ name, icon, colour, places: places.map(linkedOf(known)) });

const shareList =
  ({ knownPlaces, writeLink }: ShareListPorts) =>
  (lists: Observable<SharedList>): Observable<string> =>
    lists.pipe(concatMap((list) => knownPlaces().pipe(map(linkOf(list)), concatMap(writeLink))));

const INCOMPLETE: Received = { kind: 'incomplete' };

const placesOf = (linked: readonly LinkedPlace[], known: readonly SavedPlace[]): readonly SavedPlace[] | undefined => {
  const places = linked.map((place) => (isWhole(place) ? place : known.find(({ id }) => id === place.id)));
  return places.every((place) => place !== undefined) ? places.map(savedOf) : undefined;
};

const receivedOf =
  ({ places: linked, ...list }: ListLink) =>
  (known: readonly SavedPlace[]): Received => {
    const places = placesOf(linked, known);
    return places === undefined ? INCOMPLETE : { kind: 'received', list: { ...list, places } };
  };

const knownFor = (link: ListLink, knownPlaces: KnownPlaces): Observable<readonly SavedPlace[]> =>
  link.places.every(isWhole) ? of([]) : knownPlaces();

const receiveList =
  ({ knownPlaces, readLink }: ReceiveListPorts) =>
  (): Observable<Received> =>
    readLink().pipe(
      concatMap((link) =>
        link === undefined ? of<Received>({ kind: 'none' }) : knownFor(link, knownPlaces).pipe(map(receivedOf(link)))
      ),
      catchError(() => of(INCOMPLETE))
    );

export { type LinkedPlace, type ListLink, type ReadLink, type Received, receiveList, shareList, type WriteLink };
