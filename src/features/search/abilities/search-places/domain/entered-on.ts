import { filter, map, type Observable, share, switchMap, take, withLatestFrom } from 'rxjs';
import type { CategoryKey } from '../../../domain/categories';
import type { Found } from '../../../domain/found';
import type { Coordinates } from '../../../domain/place';
import type { Where } from '../../../domain/zone';
import { enteredInZone, zonedWhereOf } from './entered-in-zone';
import { type Entered, enteredOf, MOST_CANDIDATES } from './entered-search';
import type { Index, SearchState } from './search-state';

const shownFor = (query: string, state: SearchState): readonly Found[] =>
  state.kind === 'found' && state.query === query ? state.places : [];

const unitedWith =
  (shown: readonly Found[]) =>
  (candidates: readonly Found[]): readonly Found[] => [
    ...candidates,
    ...shown.filter((found) => !candidates.some(({ id }) => id === found.id))
  ];

type EnteredSeen = readonly [string, CategoryKey | undefined, Coordinates, Where | undefined, SearchState];

const enteredWith =
  (index$: Observable<Index>) =>
  ([query, category, reference, where, state]: EnteredSeen): Observable<Entered | undefined> =>
    index$.pipe(
      take(1),
      map((index) => {
        if (index.kind === 'unavailable') {
          return;
        }
        const zoned = zonedWhereOf(category, where);
        return zoned === undefined
          ? enteredOf({
              query,
              category,
              suggestions: index.findPlaces(query, reference),
              candidates: unitedWith(shownFor(query, state))(index.findPlaces(query, reference, MOST_CANDIDATES)),
              bears: index.bearsEveryWord(query)
            })
          : enteredInZone(query, zoned.what, zoned.zone)(index.findPlaces, index.bearsEveryWord(zoned.what));
      })
    );

type EnteredSources = readonly [
  Observable<CategoryKey | undefined>,
  Observable<Coordinates>,
  Observable<Where | undefined>,
  Observable<SearchState>
];

const isEntered = (entered: Entered | undefined): entered is Entered => entered !== undefined;

const enteredOn =
  (
    index$: Observable<Index>,
    [category$, reference$, where$, states$]: EnteredSources,
    isSearched: (typed: string) => boolean
  ) =>
  (entered: Observable<string>): Observable<Entered> =>
    entered.pipe(
      map((typed) => typed.trim()),
      filter(isSearched),
      withLatestFrom(category$, reference$, where$, states$),
      switchMap(enteredWith(index$)),
      filter(isEntered),
      share()
    );

export { enteredOn };
