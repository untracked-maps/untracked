import type {
  ExpressionSpecification,
  FilterSpecification,
  GeoJSONSourceSpecification,
  LineLayerSpecification
} from '@maplibre/maplibre-gl-style-spec';
import { map, type Observable } from 'rxjs';
import type { BikeLane, BikeLaneKind } from '../../domain/show-bike-lanes';

type BikeLanesPalette = 'light' | 'dark';

type LanesData = Extract<GeoJSONSourceSpecification['data'], { readonly type: 'FeatureCollection' }>;

type BikeLanesDrawn = {
  readonly palette: BikeLanesPalette;
  readonly lanes: Observable<readonly BikeLane[]>;
  readonly basemapSource: string;
};

type BikeLanesLayers = {
  readonly sources: Readonly<Record<string, GeoJSONSourceSpecification>>;
  readonly layers: readonly LineLayerSpecification[];
  readonly updates: Readonly<Record<string, Observable<LanesData>>>;
};

type Width = {
  readonly far: number;
  readonly middle: number;
  readonly close: number;
};

type Drawing = {
  readonly id: string;
  readonly source: string;
  readonly filter: FilterSpecification;
  readonly from: number;
  readonly colour: string;
  readonly width: Width;
  readonly line: 'solid' | 'dashed';
};

const BIKE_LANES_SOURCE = 'idfm-bike-lanes';

const COLOURS: Readonly<Record<BikeLanesPalette, Readonly<Record<BikeLaneKind, string>>>> = {
  light: { track: '#1c8b3c', lane: '#6cc07a', contraflow: '#3fa35c', shared: '#3fa35c' },
  dark: { track: '#5ad17f', lane: '#8ee0a6', contraflow: '#5ad17f', shared: '#5ad17f' }
};

const ZOOMS = { far: 11, middle: 14, close: 18 };

const SHOWN_FROM = { basemap: 13, track: 11, lane: 11, contraflow: 13, shared: 15.5 };

const WIDTHS = {
  track: { far: 1.2, middle: 2, close: 5 },
  lane: { far: 1, middle: 1.6, close: 4 },
  dashed: { far: 1, middle: 1.4, close: 3.5 }
};

const DASH = { dash: 2, gap: 1.5 };

const widthFrom = ({ far, middle, close }: Width): ExpressionSpecification => [
  'interpolate',
  ['linear'],
  ['zoom'],
  ZOOMS.far,
  far,
  ZOOMS.middle,
  middle,
  ZOOMS.close,
  close
];

const layerOf = ({ id, source, filter, from, colour, width, line }: Drawing): LineLayerSpecification => ({
  id,
  type: 'line',
  source,
  filter,
  minzoom: from,
  layout: { 'line-cap': line === 'dashed' ? 'butt' : 'round', 'line-join': 'round' },
  paint: {
    'line-color': colour,
    'line-width': widthFrom(width),
    ...(line === 'dashed' ? { 'line-dasharray': [DASH.dash, DASH.gap] } : {})
  }
});

const laneLayer = (kind: BikeLaneKind, drawing: Omit<Drawing, 'id' | 'source' | 'filter'>): LineLayerSpecification =>
  layerOf({ id: `${BIKE_LANES_SOURCE}-${kind}`, source: BIKE_LANES_SOURCE, filter: ['==', ['get', 'kind'], kind], ...drawing });

const featureOf = ({ kind, path }: BikeLane): LanesData['features'][number] => ({
  type: 'Feature',
  geometry: { type: 'LineString', coordinates: path.map(([longitude, latitude]) => [longitude, latitude]) },
  properties: { kind }
});

const dataOf = (lanes: readonly BikeLane[]): LanesData => ({ type: 'FeatureCollection', features: lanes.map(featureOf) });

const bikeLanesLayers = ({ palette, lanes, basemapSource }: BikeLanesDrawn): BikeLanesLayers => {
  const { track, lane, contraflow, shared } = COLOURS[palette];
  return {
    sources: { [BIKE_LANES_SOURCE]: { type: 'geojson', data: dataOf([]) } },
    layers: [
      {
        ...layerOf({
          id: 'basemap-bike-tracks',
          source: basemapSource,
          filter: ['==', ['get', 'subclass'], 'cycleway'],
          from: SHOWN_FROM.basemap,
          colour: track,
          width: WIDTHS.track,
          line: 'solid'
        }),
        'source-layer': 'transportation'
      },
      laneLayer('shared', { from: SHOWN_FROM.shared, colour: shared, width: WIDTHS.dashed, line: 'dashed' }),
      laneLayer('contraflow', { from: SHOWN_FROM.contraflow, colour: contraflow, width: WIDTHS.dashed, line: 'dashed' }),
      laneLayer('lane', { from: SHOWN_FROM.lane, colour: lane, width: WIDTHS.lane, line: 'solid' }),
      laneLayer('track', { from: SHOWN_FROM.track, colour: track, width: WIDTHS.track, line: 'solid' })
    ],
    updates: { [BIKE_LANES_SOURCE]: lanes.pipe(map(dataOf)) }
  };
};

export { type BikeLanesDrawn, type BikeLanesLayers, type BikeLanesPalette, bikeLanesLayers };
