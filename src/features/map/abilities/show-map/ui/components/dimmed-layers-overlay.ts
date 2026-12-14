import type { Map as MapLibreMap } from 'maplibre-gl';
import { combineLatest, fromEvent, ignoreElements, Observable, startWith, switchMap } from 'rxjs';

const DIMMED_OPACITY = 0.35;

const OPACITIES = ['icon-opacity', 'text-opacity'] as const;

const opacityOf = (dimmed: boolean): number | undefined => (dimmed ? DIMMED_OPACITY : undefined);

const shownAs = (map: MapLibreMap, layers: readonly string[], dimmed: boolean): void => {
  layers
    .filter((id) => map.getLayer(id) !== undefined)
    .flatMap((id) => OPACITIES.map((property) => ({ id, property })))
    .filter(({ id, property }) => map.getPaintProperty(id, property) !== opacityOf(dimmed))
    .map(({ id, property }) => map.setPaintProperty(id, property, opacityOf(dimmed)));
};

const dimmedWhile = (map: MapLibreMap, layers: readonly string[], dimmed: boolean): Observable<never> =>
  new Observable<never>(() => {
    shownAs(map, layers, dimmed);
    return (): void => shownAs(map, layers, false);
  });

const dimmedLayersOverlay =
  (dimmed$: Observable<boolean>, layers: readonly string[]) =>
  (map: MapLibreMap): Observable<never> =>
    combineLatest([fromEvent(map, 'styledata').pipe(startWith(undefined)), dimmed$]).pipe(
      switchMap(([, dimmed]) => dimmedWhile(map, layers, dimmed)),
      ignoreElements()
    );

export { dimmedLayersOverlay };
