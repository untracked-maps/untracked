import type { Map as MapLibreMap } from 'maplibre-gl';
import { connect, filter, from, type Observable, ReplaySubject, switchMap, take } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { MyPlace } from '../../domain/show-my-places';
import type { MyPlacesShown } from './my-places-style';

const myPlacesOverlay =
  ({ places, ...drawn }: MyPlacesShown) =>
  (target: MapLibreMap): Observable<never> =>
    places.pipe(
      connect(
        (places$) =>
          places$.pipe(
            filter((shown) => shown.length > 0),
            take(1),
            switchMap(() => from(whenOnline(() => import('./my-places-on-map')))),
            switchMap(({ drawMyPlaces }) => drawMyPlaces(target, { ...drawn, places: places$ }))
          ),
        { connector: () => new ReplaySubject<readonly MyPlace[]>(1) }
      )
    );

export { myPlacesOverlay };
