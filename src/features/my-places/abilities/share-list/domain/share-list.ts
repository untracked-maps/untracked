import { catchError, concat, concatMap, first, map, type Observable, of } from 'rxjs';
import { withoutNote } from '../../../domain/notes';
import type { SavedPlace, SharedList } from '../../../domain/place-lists';
import type { Transfer } from '../../../domain/transfer';
import { type KnownPlaces, knownFor, type LinkedPlace, linkedOf, resolvedIn } from './linked-places';
import { type ReadTransfer, transferRead } from './transfer-places';

type ListLink = Omit<SharedList, 'places'> & {
  readonly places: readonly LinkedPlace[];
};

type Received =
  | { readonly kind: 'none' }
  | { readonly kind: 'incomplete'; readonly link: 'list' | 'transfer' }
  | { readonly kind: 'received'; readonly list: SharedList }
  | { readonly kind: 'transferred'; readonly transfer: Transfer };

type WriteLink = (link: ListLink) => Observable<string>;

type ReadLink = () => Observable<ListLink | undefined>;

type ShareListPorts = {
  readonly knownPlaces: KnownPlaces;
  readonly writeLink: WriteLink;
};

type ReceiveLinkPorts = {
  readonly knownPlaces: KnownPlaces;
  readonly readLink: ReadLink;
  readonly readTransfer: ReadTransfer;
};

const NONE: Received = { kind: 'none' };

const linkOf =
  ({ name, icon, colour, places }: SharedList) =>
  (known: readonly SavedPlace[]): ListLink => ({ name, icon, colour, places: places.map(withoutNote).map(linkedOf(known)) });

const shareList =
  ({ knownPlaces, writeLink }: ShareListPorts) =>
  (lists: Observable<SharedList>): Observable<string> =>
    lists.pipe(concatMap((list) => knownPlaces().pipe(map(linkOf(list)), concatMap(writeLink))));

const listOf =
  ({ places, ...list }: ListLink) =>
  (known: readonly SavedPlace[]): Received => ({
    kind: 'received',
    list: { ...list, places: places.map(resolvedIn(known)).map(withoutNote) }
  });

const listReceived = (readLink: ReadLink, knownPlaces: KnownPlaces): Observable<Received> =>
  readLink().pipe(
    concatMap((link) => (link === undefined ? of(NONE) : knownFor(link.places, knownPlaces).pipe(map(listOf(link))))),
    catchError(() => of<Received>({ kind: 'incomplete', link: 'list' }))
  );

const transferReceived = (readTransfer: ReadTransfer, knownPlaces: KnownPlaces): Observable<Received> =>
  readTransfer().pipe(
    concatMap((link) =>
      link === undefined
        ? of(NONE)
        : transferRead(link, knownPlaces).pipe(map((transfer): Received => ({ kind: 'transferred', transfer })))
    ),
    catchError(() => of<Received>({ kind: 'incomplete', link: 'transfer' }))
  );

const receiveLink =
  ({ knownPlaces, readLink, readTransfer }: ReceiveLinkPorts) =>
  (): Observable<Received> =>
    concat(listReceived(readLink, knownPlaces), transferReceived(readTransfer, knownPlaces)).pipe(
      first(({ kind }) => kind !== 'none', NONE)
    );

export { type ListLink, type ReadLink, type Received, receiveLink, shareList, type WriteLink };
