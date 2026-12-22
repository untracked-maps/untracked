import type { Map as MapLibreMap, PointLike } from 'maplibre-gl';
import type { Directions } from '../../domain/find-route';

type ScreenPoint = { readonly x: number; readonly y: number };

const OTHER_ROUTE_LAYER = 'find-route-other';
const CHOSEN_LEG_LAYERS: readonly string[] = ['find-route', 'find-route-walk'];
const REACH = 12;

const numberAt = (map: MapLibreMap, { x, y }: ScreenPoint, layers: readonly string[], key: string): number | undefined => {
  const drawn = layers.filter((layer) => map.getLayer(layer) !== undefined);
  if (drawn.length === 0) {
    return undefined;
  }
  const box: [PointLike, PointLike] = [
    [x - REACH, y - REACH],
    [x + REACH, y + REACH]
  ];
  const found: unknown = map.queryRenderedFeatures(box, { layers: drawn })[0]?.properties[key];
  return typeof found === 'number' ? found : undefined;
};

const otherRouteAt = (map: MapLibreMap, point: ScreenPoint): number | undefined =>
  numberAt(map, point, [OTHER_ROUTE_LAYER], 'rank');

const legAt = (map: MapLibreMap, point: ScreenPoint): number | undefined => numberAt(map, point, CHOSEN_LEG_LAYERS, 'index');

const stepTouched = (directions: Directions, map: MapLibreMap, point: ScreenPoint): boolean =>
  directions.kind === 'routed' &&
  directions.detail === true &&
  (directions.step !== undefined || legAt(map, point) !== undefined);

const routeClaims = (directions: Directions, map: MapLibreMap, point: ScreenPoint): boolean =>
  otherRouteAt(map, point) !== undefined || stepTouched(directions, map, point);

export { legAt, OTHER_ROUTE_LAYER, otherRouteAt, routeClaims, type ScreenPoint };
