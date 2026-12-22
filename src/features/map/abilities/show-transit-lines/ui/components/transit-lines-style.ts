import type {
  ExpressionSpecification,
  LineLayerSpecification,
  SymbolLayerSpecification
} from '@maplibre/maplibre-gl-style-spec';
import { badgePictureId } from '../../../../ui/components/badge-pictures';

type WidthByMode = {
  readonly zoom: number;
  readonly heavyRail: number;
  readonly others: number;
};

const TRANSIT_LINES_SOURCE = 'idfm-transit-lines';

const OTHER_LINE_COLOUR = '#8c9096';

const LONG_NUMBER = 4;

const NUMBER_SIZE = { short: 11, long: 8 };

const LINE_ORDER = { heavyRail: 2, metro: 1, others: 0 };

const widthByMode = (stops: readonly WidthByMode[]): ExpressionSpecification => [
  'interpolate',
  ['linear'],
  ['zoom'],
  ...stops.flatMap(({ zoom, heavyRail, others }): (number | ExpressionSpecification)[] => [
    zoom,
    ['match', ['get', 'mode'], ['rer', 'train'], heavyRail, others]
  ])
];

const lineLayout: LineLayerSpecification['layout'] = {
  'line-cap': 'round',
  'line-join': 'round',
  'line-sort-key': [
    'case',
    ['!', ['has', 'number']],
    LINE_ORDER.others,
    ['match', ['get', 'mode'], ['rer', 'train'], LINE_ORDER.heavyRail, 'metro', LINE_ORDER.metro, LINE_ORDER.others]
  ]
};

const transitLinesStyle: readonly (LineLayerSpecification | SymbolLayerSpecification)[] = [
  {
    id: 'idfm-transit-lines-casing',
    type: 'line',
    source: TRANSIT_LINES_SOURCE,
    layout: lineLayout,
    paint: {
      'line-color': 'rgb(255 255 255 / 70%)',
      'line-width': widthByMode([
        { zoom: 10, heavyRail: 2.6, others: 2 },
        { zoom: 14, heavyRail: 4.4, others: 3.6 },
        { zoom: 17, heavyRail: 7, others: 6 }
      ])
    }
  },
  {
    id: 'idfm-transit-lines',
    type: 'line',
    source: TRANSIT_LINES_SOURCE,
    layout: lineLayout,
    paint: {
      'line-color': ['get', 'colour'],
      'line-width': widthByMode([
        { zoom: 10, heavyRail: 1.4, others: 0.9 },
        { zoom: 14, heavyRail: 2.4, others: 1.8 },
        { zoom: 17, heavyRail: 4, others: 3.2 }
      ])
    }
  },
  {
    id: 'idfm-transit-badges',
    type: 'symbol',
    source: TRANSIT_LINES_SOURCE,
    minzoom: 11.5,
    filter: ['has', 'number'],
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 200,
      'symbol-sort-key': ['match', ['get', 'mode'], ['rer', 'train'], 0, 1],
      'icon-image': [
        'match',
        ['get', 'mode'],
        'metro',
        badgePictureId('circle'),
        'tram',
        badgePictureId('rectangle'),
        badgePictureId('square')
      ],
      'icon-rotation-alignment': 'viewport',
      'text-field': ['get', 'number'],
      'text-font': ['Inter Bold'],
      'text-size': ['case', ['<', ['length', ['get', 'number']], LONG_NUMBER], NUMBER_SIZE.short, NUMBER_SIZE.long],
      'text-max-angle': 180,
      'text-rotation-alignment': 'viewport'
    },
    paint: {
      'icon-color': ['get', 'colour'],
      'icon-halo-color': '#ffffff',
      'icon-halo-width': 1.5,
      'text-color': ['get', 'ink']
    }
  }
];

export { OTHER_LINE_COLOUR, TRANSIT_LINES_SOURCE, transitLinesStyle };
