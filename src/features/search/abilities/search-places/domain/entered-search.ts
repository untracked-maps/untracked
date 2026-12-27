import type { RowKey } from '../../../domain/categories';
import { type Found, isAddress, isPlace, type Named } from '../../../domain/found';
import type { Coordinates, Place } from '../../../domain/place';

type Entered =
  | { readonly kind: 'category'; readonly category: RowKey }
  | { readonly kind: 'opened'; readonly found: Found }
  | {
      readonly kind: 'listed';
      readonly query: string;
      readonly places: readonly Place[];
      readonly from?: Coordinates;
    };

type EnteredSearch = {
  readonly query: string;
  readonly category: RowKey | undefined;
  readonly suggestions: readonly Found[];
  readonly candidates: readonly Found[];
  readonly bears: (place: Named) => boolean;
};

const MOST_CANDIDATES = 400;

const FEWEST_LISTED = 2;

const openedOf = (found: Found | undefined): Entered | undefined =>
  found === undefined ? undefined : { kind: 'opened', found };

const placesEntered = ({ query, suggestions, candidates }: EnteredSearch, bearing: readonly Place[]): Entered | undefined => {
  const listed = bearing.length >= FEWEST_LISTED ? bearing : candidates.filter(isPlace);
  return listed.length < FEWEST_LISTED ? openedOf(suggestions[0] ?? listed[0]) : { kind: 'listed', query, places: listed };
};

const enteredOf = (search: EnteredSearch): Entered | undefined => {
  const { category, suggestions, candidates, bears } = search;
  if (category !== undefined) {
    return { kind: 'category', category };
  }
  const bearing = candidates.filter(isPlace).filter(bears);
  const spots = candidates.filter((found) => found.kind === 'shared-spot');
  const spot = bearing.length === 0 ? spots[0] : spots.find(bears);
  const single = spot ?? suggestions.slice(0, 1).find(isAddress);
  return single !== undefined && bearing.length < FEWEST_LISTED ? openedOf(single) : placesEntered(search, bearing);
};

export { type Entered, enteredOf, MOST_CANDIDATES };
