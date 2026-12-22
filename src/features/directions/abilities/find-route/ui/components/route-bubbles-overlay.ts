import type { Map as MapLibreMap } from 'maplibre-gl';
import { first, type Observable, switchMap } from 'rxjs';
import type { Directions } from '../../domain/find-route';
import type { RouteTouches } from './route-bubbles';

const routeBubblesOverlay =
  (directions$: Observable<Directions>, touches: RouteTouches) =>
  (map: MapLibreMap): Observable<never> =>
    directions$.pipe(
      first(({ kind }) => kind === 'routed'),
      switchMap(() => import('./route-bubbles')),
      switchMap(({ bubblesFollowing }) => bubblesFollowing(map, directions$, touches))
    );

export { routeBubblesOverlay };
