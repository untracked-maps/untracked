import { filter, map, type Observable } from 'rxjs';
import type { Coordinates, Place } from '../../../domain/place';
import type { KindSearch } from './search-by-type';

type FoundPlaces = Extract<KindSearch, { readonly status: 'found' }>;

const isFramed = (search: KindSearch): search is FoundPlaces & { readonly places: readonly [Place, ...Place[]] } =>
  search.status === 'found' && search.framed && search.places.length > 0;

const placesShownOf = (search: FoundPlaces): readonly Place[] => [...search.places, ...(search.filters?.apart ?? [])];

const placesPinnedOf = (search: FoundPlaces): readonly Place[] =>
  search.timetabled === undefined ? placesShownOf(search) : [];

const placesFoundAt = (search$: Observable<KindSearch>): Observable<readonly [Coordinates, ...Coordinates[]]> =>
  search$.pipe(
    filter(isFramed),
    map(({ places: [first, ...others] }) => [first.coordinates, ...others.map(({ coordinates }) => coordinates)] as const)
  );

export { placesFoundAt, placesPinnedOf, placesShownOf };
