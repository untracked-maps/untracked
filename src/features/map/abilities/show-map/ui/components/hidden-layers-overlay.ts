import type { Map as MapLibreMap } from 'maplibre-gl';
import { combineLatest, fromEvent, ignoreElements, Observable, startWith, switchMap } from 'rxjs';

const visibilityOf = (hidden: boolean): 'none' | 'visible' => (hidden ? 'none' : 'visible');

const shownAs = (map: MapLibreMap, layers: readonly string[], hidden: boolean): void => {
  layers
    .filter((id) => map.getLayer(id) !== undefined)
    .map((id) => map.setLayoutProperty(id, 'visibility', visibilityOf(hidden)));
};

const hiddenWhile = (map: MapLibreMap, layers: readonly string[], hidden: boolean): Observable<never> =>
  new Observable<never>(() => {
    shownAs(map, layers, hidden);
    return (): void => shownAs(map, layers, false);
  });

const hiddenLayersOverlay =
  (hidden$: Observable<boolean>, layers: readonly string[]) =>
  (map: MapLibreMap): Observable<never> =>
    combineLatest([fromEvent(map, 'style.load').pipe(startWith(undefined)), hidden$]).pipe(
      switchMap(([, hidden]) => hiddenWhile(map, layers, hidden)),
      ignoreElements()
    );

export { hiddenLayersOverlay };
