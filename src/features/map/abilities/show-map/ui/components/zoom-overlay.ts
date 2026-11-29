import type { Map as MapLibreMap } from 'maplibre-gl';
import { type Observable, tap } from 'rxjs';
import { BY_VISITOR } from './map-moves';

type ZoomStep = 'in' | 'out';

const zoomOverlay =
  (steps$: Observable<ZoomStep>) =>
  (map: MapLibreMap): Observable<ZoomStep> =>
    steps$.pipe(tap((step) => (step === 'in' ? map.zoomIn(undefined, BY_VISITOR) : map.zoomOut(undefined, BY_VISITOR))));

export { type ZoomStep, zoomOverlay };
