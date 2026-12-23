import { catchError, combineLatest, from, map, type Observable, of } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { LoadOutlines } from '../../../../domain/outline';
import type { LoadPlaces } from '../../../../domain/place';
import type { LoadWhereFinder } from '../../domain/name-zone';
import type { FindWhere } from '../../domain/where';

const lazyWhereFinder =
  (loadPlaces: LoadPlaces, loadOutlines: LoadOutlines): LoadWhereFinder =>
  (): Observable<FindWhere> =>
    combineLatest([
      from(whenOnline(() => import('../../domain/where'))),
      loadPlaces(),
      loadOutlines().pipe(catchError(() => of([])))
    ]).pipe(map(([{ whereFinderOf }, places, outlines]) => whereFinderOf(places, outlines)));

export { lazyWhereFinder };
