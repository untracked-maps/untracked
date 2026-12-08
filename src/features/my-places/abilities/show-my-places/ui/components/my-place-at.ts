import type { Map as MapLibreMap } from 'maplibre-gl';
import { type TouchedPlace, touchedPlaceOf } from '#libraries/touched-place/touched-place';
import { MY_PLACE_NAMES_LAYER, MY_PLACES_LAYER } from './my-place-layers';

type ScreenPoint = {
  readonly x: number;
  readonly y: number;
};

const LAYERS: readonly string[] = [MY_PLACES_LAYER, MY_PLACE_NAMES_LAYER];

const myPlaceAt = (map: MapLibreMap, point: ScreenPoint): TouchedPlace | undefined => {
  const layers = LAYERS.filter((id) => map.getLayer(id) !== undefined);
  const [first] = layers.length === 0 ? [] : map.queryRenderedFeatures([point.x, point.y], { layers });
  return first === undefined ? undefined : touchedPlaceOf(first);
};

export { myPlaceAt };
