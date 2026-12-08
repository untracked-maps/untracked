import type { Map as MapLibreMap } from 'maplibre-gl';
import { distinctUntilChanged, EMPTY, from, type Observable, switchMap } from 'rxjs';
import type { Directions } from '../../domain/find-route';
import { routesOnMapOf, sameRoutesOnMap } from './route-choice.presenter';
import type { RouteLayers, RoutesOnMap } from './route-layers';

const loadRouteLayers = async (routes: RoutesOnMap): Promise<RouteLayers> =>
  (await import('./route-layers')).routeLayers(routes);

const routeBubblesOverlay =
  (directions$: Observable<Directions>, onChoose: (rank: number) => void) =>
  (map: MapLibreMap): Observable<never> =>
    directions$.pipe(
      distinctUntilChanged((before, after) => sameRoutesOnMap(routesOnMapOf(before), routesOnMapOf(after))),
      switchMap((directions) =>
        routesOnMapOf(directions) === undefined
          ? EMPTY
          : from(import('./route-bubbles')).pipe(switchMap(({ bubblesOnMap }) => bubblesOnMap(map, directions, onChoose)))
      )
    );

export { loadRouteLayers, routeBubblesOverlay };
