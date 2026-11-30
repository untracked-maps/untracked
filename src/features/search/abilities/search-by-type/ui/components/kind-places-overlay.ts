import type { Map as MapLibreMap } from 'maplibre-gl';
import { from, type Observable, switchMap } from 'rxjs';
import { placesPinned } from '../../domain/category-on-map';
import type { KindSearch } from '../../domain/search-by-type';
import type { PinPalette } from './category-pins-style';

const kindPlacesOverlay =
  (search$: Observable<KindSearch>, palette$: Observable<PinPalette>) =>
  (target: MapLibreMap): Observable<never> =>
    from(import('./category-pins-on-map')).pipe(
      switchMap(({ drawCategoryPins }) => drawCategoryPins(target, placesPinned(search$), palette$))
    );

export { kindPlacesOverlay };
