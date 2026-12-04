import { filter, map, type Observable, share, startWith, switchMap, take, withLatestFrom } from 'rxjs';
import type { CategoryKey } from '../../../domain/categories';
import type { Coordinates } from '../../../domain/place';
import type { Where } from '../../../domain/zone';
import { enteredInZone, zonedWhereOf } from './entered-in-zone';
import { type Entered, enteredOf, MOST_CANDIDATES } from './entered-search';
import type { Index } from './search-state';

const isEntered = (entered: Entered | undefined): entered is Entered => entered !== undefined;

const enteredWith =
  (index$: Observable<Index>) =>
  ([query, category, reference, where]: readonly [string, CategoryKey | undefined, Coordinates, Where | undefined]): Observable<
    Entered | undefined
  > =>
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
              candidates: index.findPlaces(query, reference, MOST_CANDIDATES),
              bears: index.bearsEveryWord(query)
            })
          : enteredInZone(query, zoned.what, zoned.zone)(index.findPlaces, index.bearsEveryWord(zoned.what));
      })
    );

type Seen = readonly [Observable<CategoryKey | undefined>, Observable<Coordinates>, Observable<Where | undefined>];

const enteredOn =
  (index$: Observable<Index>, [category$, reference$, where$]: Seen, isSearched: (typed: string) => boolean) =>
  (entered: Observable<string>): Observable<Entered> =>
    entered.pipe(
      map((typed) => typed.trim()),
      filter(isSearched),
      withLatestFrom(category$, reference$, where$.pipe(startWith(undefined))),
      switchMap(enteredWith(index$)),
      filter(isEntered),
      share()
    );

export { enteredOn };
