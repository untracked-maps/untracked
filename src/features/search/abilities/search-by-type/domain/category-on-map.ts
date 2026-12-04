import { distinctUntilChanged, map, type Observable } from 'rxjs';
import type { ListKey } from '../../../domain/categories';
import type { Place } from '../../../domain/place';
import { placesPinnedOf } from './places-found';
import type { KindSearch } from './search-by-type';

type Pinned = {
  readonly category: ListKey;
  readonly places: readonly Place[];
};

const hidesOtherPlaces = (search: KindSearch): boolean => search.status !== 'closed' && search.category !== 'metro';

const pinnedOf = (search: KindSearch): Pinned | undefined =>
  search.status === 'found' ? { category: search.category, places: placesPinnedOf(search) } : undefined;

const isPinned = (pinned: Pinned | undefined): pinned is Pinned => pinned !== undefined;

const otherPlacesHidden = (search$: Observable<KindSearch>): Observable<boolean> =>
  search$.pipe(map(hidesOtherPlaces), distinctUntilChanged());

const placesKeptOf = (search: KindSearch): readonly Place[] | undefined =>
  hidesOtherPlaces(search) ? (pinnedOf(search)?.places ?? []) : undefined;

const placesKept = (search$: Observable<KindSearch>): Observable<readonly Place[] | undefined> =>
  search$.pipe(map(placesKeptOf));

const placesPinned = (search$: Observable<KindSearch>): Observable<Pinned | undefined> => search$.pipe(map(pinnedOf));

export { isPinned, otherPlacesHidden, type Pinned, placesKept, placesPinned };
