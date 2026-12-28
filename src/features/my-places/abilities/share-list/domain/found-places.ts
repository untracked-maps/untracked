import { catchError, map, type Observable, of } from 'rxjs';
import type { SavedPlace } from '../../../domain/place-lists';
import type { Transfer } from '../../../domain/transfer';
import { isKnownIn, isWhole, type KnownPlaces, type LinkedPlace, notedLike } from './linked-places';
import { placesLinkedIn, type TransferLink, transferOf } from './transfer-places';

type MissingFrom = 'home' | 'work' | { readonly name: string };

type Missing = {
  readonly places: number;
  readonly from: readonly MissingFrom[];
};

type Found = {
  readonly transfer: Transfer;
  readonly missing: Missing;
};

type Source = {
  readonly from: MissingFrom;
  readonly places: readonly LinkedPlace[];
};

const sourcesOf = ({ lists, home, work, own }: TransferLink): readonly Source[] => [
  ...lists.map(({ name, places }) => ({ from: { name }, places })),
  ...(home === undefined ? [] : [{ from: 'home' as const, places: [home] }]),
  ...(work === undefined ? [] : [{ from: 'work' as const, places: [work] }]),
  ...own.map(({ name, place }) => ({ from: { name }, places: [place] }))
];

const missingIn = (link: TransferLink, isKnown: (place: LinkedPlace) => boolean): Missing => {
  const sources = sourcesOf(link)
    .map(({ from, places }) => ({ from, places: places.filter((place) => !isKnown(place)) }))
    .filter(({ places }) => places.length > 0);
  return {
    places: new Set(sources.flatMap(({ places }) => places.map(({ id }) => id))).size,
    from: sources.map(({ from }) => from)
  };
};

type Matching = {
  readonly isKnown: (place: LinkedPlace) => boolean;
  readonly today: (place: LinkedPlace) => LinkedPlace;
};

const knownPartOf = ({ lists, home, work, own, ...link }: TransferLink, { isKnown, today }: Matching): TransferLink => ({
  ...link,
  lists: lists.map((list) => ({ ...list, places: list.places.filter(isKnown).map(today) })),
  ...(home !== undefined && isKnown(home) ? { home: today(home) } : {}),
  ...(work !== undefined && isKnown(work) ? { work: today(work) } : {}),
  own: own.filter(({ place }) => isKnown(place)).map(({ name, icon, place }) => ({ name, icon, place: today(place) }))
});

const foundOf =
  (link: TransferLink) =>
  (known: readonly SavedPlace[]): Found => {
    const isKnown = isKnownIn(known);
    const today = (place: LinkedPlace): LinkedPlace => notedLike(known.find(({ id }) => id === place.id) ?? place, place);
    return { transfer: transferOf(knownPartOf(link, { isKnown, today }))(known), missing: missingIn(link, isKnown) };
  };

const transferFound = (link: TransferLink, knownPlaces: KnownPlaces): Observable<Found> =>
  knownPlaces().pipe(
    catchError((error: unknown) => {
      if (placesLinkedIn(link).every(isWhole)) {
        return of([]);
      }
      throw error;
    }),
    map(foundOf(link))
  );

export { type Missing, transferFound };
