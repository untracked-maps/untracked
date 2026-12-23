import { from, type Observable, switchMap } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { IndexPlaces } from '../../domain/search-places';
import type { IndexMine, Mine } from '../../domain/search-state';

const lazyMine =
  (indexSaved: IndexPlaces): IndexMine =>
  (known, saved): Observable<Mine> =>
    from(whenOnline(() => import('../../domain/saved-places'))).pipe(
      switchMap(({ mineOf }) => mineOf(indexSaved)(known, saved))
    );

export { lazyMine };
