import { kilometresBetween } from '../../../domain/distance';
import { type Coordinates, namesOf, type Place } from '../../../domain/place';
import { qualityOf, toleranceFor } from '../../../domain/word-quality';
import { indexedWordsOf, queryWordsOf } from '../../../domain/words';
import type { MapLink, ReadLink } from './map-link';

type SharedLink =
  | { readonly kind: 'place'; readonly place: Place }
  | { readonly kind: 'pin'; readonly at: Coordinates; readonly name?: string }
  | Exclude<MapLink, { readonly kind: 'point' }>;

type FindLink = (text: string) => SharedLink | undefined;

const FARTHEST_METRES = 150;

const METRES_PER_KILOMETRE = 1000;

const bears =
  (words: readonly string[]) =>
  (place: Place): boolean => {
    const terms = namesOf(place).flatMap(indexedWordsOf);
    return words.every((word) => terms.some((term) => qualityOf(word, term, toleranceFor(word, false)) !== undefined));
  };

const nearer =
  (at: Coordinates) =>
  (one: Place, other: Place): Place =>
    kilometresBetween(at, other.coordinates) < kilometresBetween(at, one.coordinates) ? other : one;

const linkedPlaceOf = (places: readonly Place[], at: Coordinates, name: string): Place | undefined => {
  const [first, ...others] = places
    .filter((place) => Math.round(kilometresBetween(at, place.coordinates) * METRES_PER_KILOMETRE) <= FARTHEST_METRES)
    .filter(bears(queryWordsOf(name)));
  return first === undefined ? undefined : others.reduce(nearer(at), first);
};

const sharedOf = (places: readonly Place[], { at, name }: Extract<MapLink, { readonly kind: 'point' }>): SharedLink => {
  const place = name === undefined ? undefined : linkedPlaceOf(places, at, name);
  if (place !== undefined) {
    return { kind: 'place', place };
  }
  return name === undefined ? { kind: 'pin', at } : { kind: 'pin', at, name };
};

const linkFinderOf =
  (readLink: ReadLink, places: readonly Place[]): FindLink =>
  (text): SharedLink | undefined => {
    const link = readLink(text);
    return link?.kind === 'point' ? sharedOf(places, link) : link;
  };

export { type FindLink, linkFinderOf, type SharedLink };
