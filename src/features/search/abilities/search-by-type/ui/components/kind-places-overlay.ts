import type { Map as MapLibreMap } from 'maplibre-gl';
import { connect, filter, from, type Observable, ReplaySubject, switchMap, take } from 'rxjs';
import { type Pinned, placesPinned } from '../../domain/category-on-map';
import type { KindSearch } from '../../domain/search-by-type';
import type { PinPalette } from './category-pins-style';

const isPinned = (pinned: Pinned | undefined): pinned is Pinned => pinned !== undefined;

const kindPlacesOverlay =
  (search$: Observable<KindSearch>, palette$: Observable<PinPalette>) =>
  (target: MapLibreMap): Observable<never> =>
    placesPinned(search$).pipe(
      connect(
        (pinned$) =>
          pinned$.pipe(
            filter(isPinned),
            take(1),
            switchMap(() => from(import('./category-pins-on-map'))),
            switchMap(({ drawCategoryPins }) => drawCategoryPins(target, pinned$, palette$))
          ),
        { connector: () => new ReplaySubject<Pinned | undefined>(1) }
      )
    );

export { kindPlacesOverlay };
