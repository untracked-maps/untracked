import { from, map, type Observable } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { Named } from '../../../../domain/found';
import type { IndexPlaces } from '../../domain/search-places';
import type { FindPlaces } from '../../domain/search-state';

const miniSearchIndex: IndexPlaces = (places: readonly Named[]): Observable<FindPlaces> =>
  from(whenOnline(() => import('./searchable-index'))).pipe(map(({ searchableIndexOf }) => searchableIndexOf(places)));

export { miniSearchIndex };
