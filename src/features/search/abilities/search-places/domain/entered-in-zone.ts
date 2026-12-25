import type { RowKey } from '../../../domain/categories';
import type { FindFound, Found } from '../../../domain/found';
import type { Place } from '../../../domain/place';
import type { Where, Zone } from '../../../domain/zone';
import { type Entered, enteredOf, MOST_CANDIDATES } from './entered-search';
import type { Index, SearchState } from './search-state';

const isInside =
  ({ bounds }: Zone) =>
  ({ coordinates: { longitude, latitude } }: Found): boolean =>
    longitude >= bounds.west && longitude <= bounds.east && latitude >= bounds.south && latitude <= bounds.north;

type ZonedWhere = Extract<Where, { readonly zone: Zone }>;

const zonedWhereOf = (category: RowKey | undefined, where: Where | undefined): ZonedWhere | undefined =>
  category === undefined && where !== undefined && 'zone' in where ? where : undefined;

const enteredInZone =
  (query: string, what: string, zone: Zone) =>
  (findPlaces: FindFound, bears: (place: Place) => boolean): Entered | undefined => {
    const entered = enteredOf({
      query,
      category: undefined,
      suggestions: [],
      candidates: findPlaces(what, zone.center, MOST_CANDIDATES).filter(isInside(zone)),
      bears
    });
    return entered?.kind === 'listed' ? { ...entered, from: zone.center } : entered;
  };

const countedInZone =
  (zoned: ZonedWhere | undefined, { findPlaces, bearsEveryWord }: Pick<Index, 'findPlaces' | 'bearsEveryWord'>) =>
  (state: SearchState): SearchState => {
    if (zoned === undefined || state.kind !== 'not-found') {
      return state;
    }
    const entered = enteredInZone(state.query, zoned.what, zoned.zone)(findPlaces, bearsEveryWord(zoned.what));
    return entered === undefined ? state : { ...state, inZone: entered.kind === 'listed' ? entered.places.length : 1 };
  };

export { countedInZone, enteredInZone, zonedWhereOf };
