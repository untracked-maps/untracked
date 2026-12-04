import type { Map as MapLibreMap } from 'maplibre-gl';
import { combineLatest, connect, filter, from, map, type Observable, ReplaySubject, switchMap, take } from 'rxjs';
import { isPinned, type Pinned, placesPinned } from '../../domain/category-on-map';
import type { KindSearch } from '../../domain/search-by-type';
import type { PinPalette } from './category-pins-style';

type Apart = readonly { readonly id: string }[];

const without = (pinned: Pinned | undefined, apart: Apart): Pinned | undefined =>
  pinned === undefined
    ? undefined
    : { ...pinned, places: pinned.places.filter(({ id }) => !apart.some((place) => place.id === id)) };

const kindPlacesOverlay =
  (search$: Observable<KindSearch>, palette$: Observable<PinPalette>, apart$: Observable<Apart>) =>
  (target: MapLibreMap): Observable<never> =>
    combineLatest([placesPinned(search$), apart$]).pipe(
      map(([pinned, apart]) => without(pinned, apart)),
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
