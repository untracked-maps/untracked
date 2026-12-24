import type { GeoJSONSource, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import { combineLatest, fromEvent, ignoreElements, Observable, startWith, switchMap, tap } from 'rxjs';
import type { StationView } from '../../domain/show-station';
import { exitsData, STATION_EXITS_SOURCE, stationExitsLayers } from './station-exits-style';

const hasStyle = (map: MapLibreMap): boolean => {
  const style: StyleSpecification | undefined = map.getStyle();
  return style !== undefined;
};

const layersOn = (map: MapLibreMap): Observable<MapLibreMap> =>
  new Observable<MapLibreMap>((subscriber) => {
    if (hasStyle(map)) {
      subscriber.next(
        stationExitsLayers.reduce(
          (drawn, layer) => drawn.addLayer(layer),
          map.addSource(STATION_EXITS_SOURCE, { type: 'geojson', data: exitsData({ status: 'none' }) })
        )
      );
    }
    return (): void => {
      stationExitsLayers.filter(({ id }) => map.getLayer(id) !== undefined).map(({ id }) => map.removeLayer(id));
      if (map.getSource(STATION_EXITS_SOURCE) !== undefined) {
        map.removeSource(STATION_EXITS_SOURCE);
      }
    };
  });

const drawStationExits = (map: MapLibreMap, station$: Observable<StationView>): Observable<never> =>
  combineLatest([
    fromEvent(map, 'style.load').pipe(
      startWith(undefined),
      switchMap(() => layersOn(map))
    ),
    station$
  ]).pipe(
    tap(([drawn, view]) => drawn.getSource<GeoJSONSource>(STATION_EXITS_SOURCE)?.setData(exitsData(view))),
    ignoreElements()
  );

export { drawStationExits };
