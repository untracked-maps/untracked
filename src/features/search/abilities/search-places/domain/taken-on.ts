import { filter, map, type Observable, share, switchMap, take } from 'rxjs';
import type { Found } from '../../../domain/found';
import type { SearchState } from './search-state';

const firstOf = (states$: Observable<SearchState>, text: string): Observable<Found> =>
  states$.pipe(
    map((state) => (state.kind === 'found' && state.query === text ? state.places[0] : undefined)),
    filter((found) => found !== undefined),
    take(1)
  );

const takenOn =
  (states$: Observable<SearchState>) =>
  (taking: Observable<string>): Observable<Found> =>
    taking.pipe(
      switchMap((typed) => firstOf(states$, typed.trim())),
      share()
    );

export { takenOn };
