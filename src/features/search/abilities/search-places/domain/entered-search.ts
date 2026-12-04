import type { CategoryKey } from '../../../domain/categories';
import { type Found, isAddress } from '../../../domain/found';
import type { Coordinates, Place } from '../../../domain/place';

type Entered =
  | { readonly kind: 'category'; readonly category: CategoryKey }
  | { readonly kind: 'opened'; readonly found: Found }
  | {
      readonly kind: 'listed';
      readonly query: string;
      readonly places: readonly Place[];
      readonly from?: Coordinates;
    };

type EnteredSearch = {
  readonly query: string;
  readonly category: CategoryKey | undefined;
  readonly suggestions: readonly Found[];
  readonly candidates: readonly Found[];
  readonly bears: (place: Place) => boolean;
};

const MOST_CANDIDATES = 400;

const FEWEST_LISTED = 2;

const isPlace = (found: Found): found is Place => !isAddress(found);

const openedOf = (found: Found | undefined): Entered | undefined =>
  found === undefined ? undefined : { kind: 'opened', found };

const enteredOf = ({ query, category, suggestions, candidates, bears }: EnteredSearch): Entered | undefined => {
  if (category !== undefined) {
    return { kind: 'category', category };
  }
  const places = candidates.filter(isPlace);
  const bearing = places.filter(bears);
  const [first] = suggestions;
  if (first !== undefined && isAddress(first) && bearing.length < FEWEST_LISTED) {
    return openedOf(first);
  }
  const listed = bearing.length >= FEWEST_LISTED ? bearing : places;
  return listed.length < FEWEST_LISTED ? openedOf(first ?? listed[0]) : { kind: 'listed', query, places: listed };
};

export { type Entered, enteredOf, isPlace, MOST_CANDIDATES };
