import { from, map, type Observable } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { LoadPlaces } from '../../../../domain/place';
import type { AskOnline, Covers } from '../../domain/online-answers';
import type { LoadOnline } from '../../domain/search-places';

const lazyOnline =
  (loadPlaces: LoadPlaces, covers: Covers, language: string): LoadOnline =>
  (): Observable<AskOnline> =>
    from(whenOnline(() => import('../photon/fake-online-answers'))).pipe(
      map(({ fakeOnlineAnswers }) => fakeOnlineAnswers(loadPlaces, covers, language))
    );

export { lazyOnline };
