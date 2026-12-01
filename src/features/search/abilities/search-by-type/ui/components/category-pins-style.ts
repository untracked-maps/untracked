import type { GeoJSONSourceSpecification, SymbolLayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import type { CategoryKey } from '../../../../domain/categories';
import type { Place } from '../../../../domain/place';
import DRAWINGS from '../../../../ui/components/category-drawings.json' with { type: 'json' };
import { CATEGORY_NAMES_LAYER, CATEGORY_PINS_LAYER } from './category-pin-layers';

type PinPalette = 'light' | 'dark';

type CategoryPinsData = Extract<GeoJSONSourceSpecification['data'], { readonly type: 'FeatureCollection' }>;

const CATEGORY_PINS_SOURCE = 'category-pins';

const PIN_SIZE = 1.15;

const NAME_SIZE = 12.5;

const NAME_OFFSET = 1.5;

const NAME_WIDTH = 8;

const HALO_WIDTH = 1.8;

const HALOS: Readonly<Record<PinPalette, string>> = { light: '#FFFFFF', dark: 'rgba(22,24,28,0.9)' };

const nameColourOf = (category: CategoryKey, palette: PinPalette): string => DRAWINGS[category].names[palette];

const pinIconOf = (category: CategoryKey): string => `category-pin-${category}`;

const categoryPinsData = (places: readonly Place[]): CategoryPinsData => ({
  type: 'FeatureCollection',
  features: places.map(({ id, name, coordinates }, rank) => ({
    type: 'Feature',
    properties: { id, name, rank },
    geometry: { type: 'Point', coordinates: [coordinates.longitude, coordinates.latitude] }
  }))
});

const namesLayer = (category: CategoryKey, palette: PinPalette): SymbolLayerSpecification => ({
  id: CATEGORY_NAMES_LAYER,
  type: 'symbol',
  source: CATEGORY_PINS_SOURCE,
  layout: {
    'text-field': ['get', 'name'],
    'text-font': ['Inter Bold'],
    'text-size': NAME_SIZE,
    'text-max-width': NAME_WIDTH,
    'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
    'text-radial-offset': NAME_OFFSET,
    'text-justify': 'auto',
    'symbol-sort-key': ['get', 'rank']
  },
  paint: { 'text-color': nameColourOf(category, palette), 'text-halo-color': HALOS[palette], 'text-halo-width': HALO_WIDTH }
});

const pinsLayer = (category: CategoryKey): SymbolLayerSpecification => ({
  id: CATEGORY_PINS_LAYER,
  type: 'symbol',
  source: CATEGORY_PINS_SOURCE,
  layout: {
    'icon-image': pinIconOf(category),
    'icon-size': PIN_SIZE,
    'icon-allow-overlap': true,
    'icon-padding': 0,
    'symbol-sort-key': ['-', ['get', 'rank']]
  }
});

const categoryPinsLayers = (category: CategoryKey, palette: PinPalette): readonly SymbolLayerSpecification[] => [
  namesLayer(category, palette),
  pinsLayer(category)
];

export { CATEGORY_PINS_SOURCE, categoryPinsData, categoryPinsLayers, type PinPalette, pinIconOf };
