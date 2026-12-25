import type { Map as MapLibreMap } from 'maplibre-gl';
import { connect, filter, from, type Observable, ReplaySubject, switchMap, take } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import { type Apart, isPinned, type Pinned, placesPinned } from '../../domain/category-on-map';
import type { KindSearch } from '../../domain/search-by-type';
import type { PinPalette } from './category-pins-style';

const kindPlacesOverlay =
  (
    search$: Observable<KindSearch>,
    palette$: Observable<PinPalette>,
    apart$: Observable<Apart>,
    open$: Observable<string | undefined>
  ) =>
  (target: MapLibreMap): Observable<never> =>
    placesPinned(search$, apart$, open$).pipe(
      connect(
        (pinned$) =>
          pinned$.pipe(
            filter(isPinned),
            take(1),
            switchMap(() => from(whenOnline(() => import('./category-pins-on-map')))),
            switchMap(({ drawCategoryPins }) => drawCategoryPins(target, pinned$, palette$))
          ),
        { connector: () => new ReplaySubject<Pinned | undefined>(1) }
      )
    );

export { kindPlacesOverlay };
