import type { Map as MapLibreMap } from 'maplibre-gl';
import { from, type Observable, switchMap } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { StationView } from '../../domain/show-station';

const stationExitsOverlay =
  (station$: Observable<StationView>) =>
  (map: MapLibreMap): Observable<never> =>
    from(whenOnline(() => import('./station-exits-on-map'))).pipe(
      switchMap(({ drawStationExits }) => drawStationExits(map, station$))
    );

export { stationExitsOverlay };
