import type {
  FillLayerSpecification,
  LineLayerSpecification,
  SymbolLayerSpecification
} from '@maplibre/maplibre-gl-style-spec';
import type { Palette } from './colours';
import { exponentialZoom, isGeometry, localName } from './expressions';
import { fonts } from './fonts';
import { fromTiles } from './tiles';

const waterLayers = (palette: Palette): (FillLayerSpecification | LineLayerSpecification)[] => [
  { id: 'water', type: 'fill', ...fromTiles('water'), paint: { 'fill-color': palette.water } },
  {
    id: 'waterway',
    type: 'line',
    ...fromTiles('waterway'),
    paint: {
      'line-color': palette.water,
      'line-width': exponentialZoom([
        { zoom: 10, value: 1 },
        { zoom: 18, value: 8 }
      ])
    }
  }
];

const waterNames =
  (palette: Palette) =>
  (sourceLayer: string, placement: 'point' | 'line'): SymbolLayerSpecification => ({
    id: `${sourceLayer}-${placement}`,
    type: 'symbol',
    ...fromTiles(sourceLayer),
    filter: isGeometry(placement === 'point' ? 'Point' : 'LineString'),
    layout: {
      'symbol-placement': placement,
      'text-field': localName,
      'text-font': fonts.medium,
      'text-size': exponentialZoom([
        { zoom: 12, value: 12 },
        { zoom: 16, value: 15 }
      ]),
      'text-letter-spacing': 0.08
    },
    paint: { 'text-color': palette.waterLabel, 'text-halo-color': palette.placeHalo, 'text-halo-width': 1 }
  });

const waterNameLayers = (palette: Palette): SymbolLayerSpecification[] => {
  const named = waterNames(palette);
  return [named('water_name', 'point'), named('water_name', 'line'), named('waterway', 'line')];
};

export { waterLayers, waterNameLayers };
