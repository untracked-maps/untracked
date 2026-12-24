import type { Map as MapLibreMap } from 'maplibre-gl';
import { first, type Observable, switchMap } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { Directions } from '../../domain/find-route';
import type { RouteTouches } from './route-bubbles';

const routeBubblesOverlay =
  (directions$: Observable<Directions>, touches: RouteTouches) =>
  (map: MapLibreMap): Observable<never> =>
    directions$.pipe(
      first(({ kind }) => kind !== 'closed'),
      switchMap(() => whenOnline(() => import('./route-bubbles'))),
      switchMap(({ bubblesFollowing }) => bubblesFollowing(map, directions$, touches))
    );

export { routeBubblesOverlay };
