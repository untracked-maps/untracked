import { combineLatest, distinctUntilChanged, map, type Observable } from 'rxjs';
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

type Apart = readonly { readonly id: string }[];

const pinnedApart = ([pinned, apart, open]: readonly [Pinned | undefined, Apart, string | undefined]): Pinned | undefined =>
  pinned === undefined
    ? undefined
    : { ...pinned, places: pinned.places.filter(({ id }) => id !== open && !apart.some((place) => place.id === id)) };

const isPinned = (pinned: Pinned | undefined): pinned is Pinned => pinned !== undefined;

const CLOSED: KindSearch = { status: 'closed' };

const searchOnMap = (search$: Observable<KindSearch>, covered$: Observable<boolean>): Observable<KindSearch> =>
  combineLatest([search$, covered$]).pipe(map(([search, covered]) => (covered ? CLOSED : search)));

const otherPlacesHidden = (search$: Observable<KindSearch>): Observable<boolean> =>
  search$.pipe(map(hidesOtherPlaces), distinctUntilChanged());

const placesKeptOf = (search: KindSearch): readonly Place[] | undefined =>
  hidesOtherPlaces(search) ? (pinnedOf(search)?.places ?? []) : undefined;

const placesKept = (search$: Observable<KindSearch>): Observable<readonly Place[] | undefined> =>
  search$.pipe(map(placesKeptOf));

const placesPinned = (
  search$: Observable<KindSearch>,
  apart$: Observable<Apart>,
  open$: Observable<string | undefined>
): Observable<Pinned | undefined> => combineLatest([search$.pipe(map(pinnedOf)), apart$, open$]).pipe(map(pinnedApart));

export { type Apart, isPinned, otherPlacesHidden, type Pinned, placesKept, placesPinned, searchOnMap };
