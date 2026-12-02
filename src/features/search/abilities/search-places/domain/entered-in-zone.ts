import type { CategoryKey } from '../../../domain/categories';
import type { FindFound, Found } from '../../../domain/found';
import type { Place } from '../../../domain/place';
import type { Where, Zone } from '../../../domain/zone';
import { type Entered, enteredOf, MOST_CANDIDATES } from './entered-search';

const isInside =
  ({ bounds }: Zone) =>
  ({ coordinates: { longitude, latitude } }: Found): boolean =>
    longitude >= bounds.west && longitude <= bounds.east && latitude >= bounds.south && latitude <= bounds.north;

type ZonedWhere = Extract<Where, { readonly zone: Zone }>;

const zonedWhereOf = (category: CategoryKey | undefined, where: Where | undefined): ZonedWhere | undefined =>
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

export { enteredInZone, zonedWhereOf };
