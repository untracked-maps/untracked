import { distinctUntilChanged, map, type Observable } from 'rxjs';
import type { CategoryKey } from '../../../domain/categories';
import type { Place } from '../../../domain/place';
import { placesPinnedOf } from './places-found';
import type { KindSearch } from './search-by-type';

type Pinned = {
  readonly category: CategoryKey;
  readonly places: readonly Place[];
};

const hidesOtherPlaces = (search: KindSearch): boolean => search.status !== 'closed' && search.category !== 'metro';

const pinnedOf = (search: KindSearch): Pinned | undefined =>
  search.status === 'found' ? { category: search.category, places: placesPinnedOf(search) } : undefined;

const isPinned = (pinned: Pinned | undefined): pinned is Pinned => pinned !== undefined;

const otherPlacesHidden = (search$: Observable<KindSearch>): Observable<boolean> =>
  search$.pipe(map(hidesOtherPlaces), distinctUntilChanged());

const placesPinned = (search$: Observable<KindSearch>): Observable<Pinned | undefined> => search$.pipe(map(pinnedOf));

export { isPinned, otherPlacesHidden, type Pinned, placesPinned };
