import { combineLatest, map, type Observable, of, switchMap } from 'rxjs';
import type { Index, IndexMine, Mine, SavedPlace } from './search-state';

type Ready = readonly [Index, Mine];

const NONE: Mine = { lead: () => (places) => ({ places }) };

const mineIn = (index: Index, saved: readonly SavedPlace[], indexMine: IndexMine | undefined): Observable<Mine> =>
  index.kind === 'unavailable' || indexMine === undefined || saved.length === 0 ? of(NONE) : indexMine(index.known, saved);

const readyOf = (
  index$: Observable<Index>,
  saved$: Observable<readonly SavedPlace[]>,
  indexMine: IndexMine | undefined
): Observable<Ready> =>
  combineLatest([index$, saved$]).pipe(
    switchMap(([index, saved]) => mineIn(index, saved, indexMine).pipe(map((mine): Ready => [index, mine])))
  );

export { type Ready, readyOf };
