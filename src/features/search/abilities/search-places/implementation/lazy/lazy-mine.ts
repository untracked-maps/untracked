import { from, type Observable, switchMap } from 'rxjs';
import type { IndexPlaces } from '../../domain/search-places';
import type { IndexMine, Mine } from '../../domain/search-state';

const lazyMine =
  (indexSaved: IndexPlaces): IndexMine =>
  (known, saved): Observable<Mine> =>
    from(import('../../domain/saved-places')).pipe(switchMap(({ mineOf }) => mineOf(indexSaved)(known, saved)));

export { lazyMine };
