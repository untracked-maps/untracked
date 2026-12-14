import type { Map as MapLibreMap } from 'maplibre-gl';
import { first, type Observable, switchMap } from 'rxjs';
import type { Directions } from '../../domain/find-route';

const routeBubblesOverlay =
  (directions$: Observable<Directions>, onChoose: (rank: number) => void, onStep: (step: number | undefined) => void) =>
  (map: MapLibreMap): Observable<never> =>
    directions$.pipe(
      first(({ kind }) => kind === 'routed'),
      switchMap(() => import('./route-bubbles')),
      switchMap(({ bubblesFollowing }) => bubblesFollowing(map, directions$, onChoose, onStep))
    );

export { routeBubblesOverlay };
