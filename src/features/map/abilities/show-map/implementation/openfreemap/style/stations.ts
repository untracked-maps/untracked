import type { SymbolLayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import type { Palette } from './colours';
import { exponentialZoom, isOneOf, localName } from './expressions';
import { fonts } from './fonts';
import { metroIcon } from './sprite';
import { fromTiles } from './tiles';

const STATION = 'station';

const STATION_NAME = 'station-name';

const STATION_LAYERS: readonly string[] = [STATION, STATION_NAME];

const stations: Pick<SymbolLayerSpecification, 'type' | 'source' | 'source-layer' | 'filter'> = {
  type: 'symbol',
  ...fromTiles('poi'),
  filter: ['all', ['==', ['get', 'class'], 'railway'], isOneOf('subclass', ['subway', 'station', 'halt'])]
};

const marks: SymbolLayerSpecification = {
  id: STATION,
  ...stations,
  minzoom: 13,
  layout: {
    'icon-image': metroIcon,
    'icon-size': exponentialZoom([
      { zoom: 13, value: 0.62 },
      { zoom: 16, value: 1 }
    ]),
    'icon-allow-overlap': true,
    'icon-padding': 0
  }
};

const stationLayers = (palette: Palette): SymbolLayerSpecification[] => [
  {
    id: STATION_NAME,
    ...stations,
    minzoom: 14.5,
    layout: {
      'text-field': localName,
      'text-font': fonts.semibold,
      'text-size': 12,
      'text-anchor': 'left',
      'text-offset': [1, 0],
      'text-padding': 0
    },
    paint: { 'text-color': palette.stationLabel, 'text-halo-color': palette.halo, 'text-halo-width': 1.6 }
  },
  marks
];

export { STATION_LAYERS, stationLayers };
