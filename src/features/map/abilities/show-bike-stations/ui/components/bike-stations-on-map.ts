import type { MapGeoJSONFeature, Map as MapLibreMap } from 'maplibre-gl';
import { filter, fromEvent, ignoreElements, type Observable, tap } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { BikeStation } from '../../domain/show-bike-stations';
import type { BikeStationsLayers } from './bike-stations-style';

type ScreenPoint = { readonly x: number; readonly y: number };

const BIKE_STATIONS_LAYER = 'bike-stations';

const REACH = 20;

const loadBikeStationsLayers = async (stations: Observable<readonly BikeStation[]>): Promise<BikeStationsLayers> =>
  (await whenOnline(() => import('./bike-stations-style'))).bikeStationsLayers(stations);

const bikeStationsAboveAll = (map: MapLibreMap): Observable<never> =>
  fromEvent(map, 'styledata').pipe(
    filter(() => map.getLayer(BIKE_STATIONS_LAYER) !== undefined && map.getLayersOrder().at(-1) !== BIKE_STATIONS_LAYER),
    tap(() => map.moveLayer(BIKE_STATIONS_LAYER)),
    ignoreElements()
  );

const distanceFrom =
  (map: MapLibreMap, { x, y }: ScreenPoint) =>
  ({ geometry }: MapGeoJSONFeature): number => {
    const [longitude, latitude] = geometry.type === 'Point' ? geometry.coordinates : [];
    const centre = map.project([Number(longitude), Number(latitude)]);
    return Math.hypot(centre.x - x, centre.y - y);
  };

const bikeStationAt = (map: MapLibreMap, point: ScreenPoint): string | undefined => {
  if (map.getLayer(BIKE_STATIONS_LAYER) === undefined) {
    return undefined;
  }
  const { x, y } = point;
  const distance = distanceFrom(map, point);
  const [nearest] = map
    .queryRenderedFeatures(
      [
        [x - REACH, y - REACH],
        [x + REACH, y + REACH]
      ],
      { layers: [BIKE_STATIONS_LAYER] }
    )
    .filter((station) => distance(station) <= REACH)
    .toSorted((one, other) => distance(one) - distance(other));
  return nearest === undefined ? undefined : String(nearest.properties['id']);
};

export { bikeStationAt, bikeStationsAboveAll, loadBikeStationsLayers };
