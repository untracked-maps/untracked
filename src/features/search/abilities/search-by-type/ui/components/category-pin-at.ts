import type { MapGeoJSONFeature, Map as MapLibreMap } from 'maplibre-gl';
import { CATEGORY_NAMES_LAYER, CATEGORY_PINS_LAYER } from './category-pin-layers';

type ScreenPoint = {
  readonly x: number;
  readonly y: number;
};

const PIN_LAYERS: readonly string[] = [CATEGORY_NAMES_LAYER, CATEGORY_PINS_LAYER];

const rankOf = ({ properties }: MapGeoJSONFeature): number => Number(properties['rank']);

const categoryPinAt = (map: MapLibreMap, point: ScreenPoint): string | undefined => {
  const layers = PIN_LAYERS.filter((id) => map.getLayer(id) !== undefined);
  const touched = layers.length === 0 ? [] : map.queryRenderedFeatures([point.x, point.y], { layers });
  const [first] = touched.toSorted((one, other) => rankOf(one) - rankOf(other));
  return first === undefined ? undefined : String(first.properties['id']);
};

export { categoryPinAt };
