import type { CategoryKey } from '../../../domain/categories';
import { type Found, isAddress } from '../../../domain/found';
import type { Place } from '../../../domain/place';
import { indexedWordsOf, queryWordsOf } from '../../../domain/words';

type Entered =
  | { readonly kind: 'category'; readonly category: CategoryKey }
  | { readonly kind: 'opened'; readonly found: Found }
  | { readonly kind: 'listed'; readonly query: string; readonly places: readonly Place[] };

type EnteredSearch = {
  readonly query: string;
  readonly category: CategoryKey | undefined;
  readonly suggestions: readonly Found[];
  readonly candidates: readonly Found[];
};

const MOST_CANDIDATES = 400;

const FEWEST_LISTED = 2;

const isPlace = (found: Found): found is Place => !isAddress(found);

const bearsEveryWord =
  (words: readonly string[]) =>
  (place: Place): boolean => {
    const named = new Set(indexedWordsOf(place.name));
    return words.every((word) => named.has(word));
  };

const openedOf = (found: Found | undefined): Entered | undefined =>
  found === undefined ? undefined : { kind: 'opened', found };

const enteredOf = ({ query, category, suggestions, candidates }: EnteredSearch): Entered | undefined => {
  if (category !== undefined) {
    return { kind: 'category', category };
  }
  const places = candidates.filter(isPlace);
  const bearing = places.filter(bearsEveryWord(queryWordsOf(query)));
  const [first] = suggestions;
  if (first !== undefined && isAddress(first) && bearing.length < FEWEST_LISTED) {
    return openedOf(first);
  }
  const listed = bearing.length >= FEWEST_LISTED ? bearing : places;
  return listed.length < FEWEST_LISTED ? openedOf(first ?? listed[0]) : { kind: 'listed', query, places: listed };
};

export { type Entered, enteredOf, MOST_CANDIDATES };
