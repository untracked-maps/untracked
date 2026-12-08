import type { Map as MapLibreMap, PointLike } from 'maplibre-gl';

type ScreenPoint = { readonly x: number; readonly y: number };

const OTHER_ROUTE_LAYER = 'find-route-other';
const REACH = 12;

const otherRouteAt = (map: MapLibreMap, { x, y }: ScreenPoint): number | undefined => {
  if (map.getLayer(OTHER_ROUTE_LAYER) === undefined) {
    return undefined;
  }
  const box: [PointLike, PointLike] = [
    [x - REACH, y - REACH],
    [x + REACH, y + REACH]
  ];
  const rank: unknown = map.queryRenderedFeatures(box, { layers: [OTHER_ROUTE_LAYER] })[0]?.properties['rank'];
  return typeof rank === 'number' ? rank : undefined;
};

export { OTHER_ROUTE_LAYER, otherRouteAt };
