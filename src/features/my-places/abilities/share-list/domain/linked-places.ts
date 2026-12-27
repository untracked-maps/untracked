import { type Observable, of } from 'rxjs';
import { type SavedPlace, savedOf } from '../../../domain/place-lists';

type PlaceByIdentifier = { readonly id: string; readonly note?: string };

type LinkedPlace = SavedPlace | PlaceByIdentifier;

type KnownPlaces = () => Observable<readonly SavedPlace[]>;

const notedLike = <Place extends PlaceByIdentifier>(place: Place, { note }: LinkedPlace): Place =>
  note === undefined ? place : { ...place, note };

const isWhole = (place: LinkedPlace): place is SavedPlace => 'coordinates' in place;

const linkedOf =
  (known: readonly SavedPlace[]) =>
  (place: SavedPlace): LinkedPlace =>
    known.some(({ id }) => id === place.id) ? notedLike({ id: place.id }, place) : savedOf(place);

const isKnownIn =
  (known: readonly SavedPlace[]) =>
  (place: LinkedPlace): boolean =>
    isWhole(place) || known.some(({ id }) => id === place.id);

const unknown = (): never => {
  throw new Error('A place of the link is unknown to the app.');
};

const resolvedIn =
  (known: readonly SavedPlace[]) =>
  (place: LinkedPlace): SavedPlace =>
    savedOf(isWhole(place) ? place : notedLike(known.find(({ id }) => id === place.id) ?? unknown(), place));

const knownFor = (places: readonly LinkedPlace[], knownPlaces: KnownPlaces): Observable<readonly SavedPlace[]> =>
  places.every(isWhole) ? of([]) : knownPlaces();

export { isKnownIn, isWhole, type KnownPlaces, knownFor, type LinkedPlace, linkedOf, notedLike, resolvedIn };
