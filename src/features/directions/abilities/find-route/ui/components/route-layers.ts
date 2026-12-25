import type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  LineLayerSpecification,
  SourceSpecification
} from 'maplibre-gl';
import type { Itinerary, Leg } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { OTHER_ROUTE_LAYER } from './other-route-at';
import { edgeOf, ROUTE_BLUE, stepColourOf, WALK_GREY } from './route-colours';
import { roundedCorners } from './route-geometry';

type RouteLayers = {
  readonly sources: Readonly<Record<string, SourceSpecification>>;
  readonly layers: readonly LayerSpecification[];
};

type RoutesOnMap = {
  readonly chosen: Itinerary;
  readonly whole?: Itinerary;
  readonly others: readonly { readonly rank: number; readonly route: Itinerary }[];
  readonly step?: number;
};

type RoutePalette = 'light' | 'dark';

type Line = {
  readonly type: 'Feature';
  readonly properties: {
    readonly rank: number;
    readonly index: number;
    readonly faded: boolean;
    readonly dotted: boolean;
    readonly color: string;
    readonly edge: string;
    readonly ridden: boolean;
  };
  readonly geometry: { readonly type: 'LineString'; readonly coordinates: readonly (readonly [number, number])[] };
};

type End = {
  readonly type: 'Feature';
  readonly properties: { readonly color: string };
  readonly geometry: { readonly type: 'Point'; readonly coordinates: readonly [number, number] };
};

const ROUTE_ID = 'find-route';
const RIM_ID = 'find-route-rim';
const EDGE_ID = 'find-route-edge';
const WALK_ID = 'find-route-walk';
const STEP_ID = 'find-route-step';
const OTHER_ID = OTHER_ROUTE_LAYER;
const OTHER_EDGE_ID = 'find-route-other-edge';
const OTHER_LINE_ID = 'find-route-other-line';
const RIM_BLUE = '#7FAEF2';
const OTHER_GREY = '#A3ADBA';
const OTHER_EDGE_GREY = '#7F8A98';
const HALOS: Readonly<Record<RoutePalette, string>> = { light: '#FFFFFF', dark: '#1E2126' };
type Widths = { readonly far: number; readonly near: number };

const WIDENING = 1.4;
const FAR_ZOOM = 12;
const NEAR_ZOOM = 18;
const RIM: Widths = { far: 7.5, near: 15 };
const EDGE: Widths = { far: 5.2, near: 11 };
const LINE: Widths = { far: 3.4, near: 7.5 };
const DOTS: Widths = { far: 3.2, near: 5.5 };
const OTHER_RIM: Widths = { far: 6, near: 12 };
const OTHER_EDGE: Widths = { far: 4.16, near: 8.8 };
const OTHER_LINE: Widths = { far: 2.72, near: 6 };
const DOT_GAP = 1.7;
const NOT_CHOSEN = -1;
const FADED_OPACITY = 0.3;
const END_RADIUS = 6;
const END_RING = 3.5;

const ridden = (leg: Leg): boolean => leg.mode === 'transit' || leg.rental !== undefined;

const positionOf = ({ longitude, latitude }: Coordinates): readonly [number, number] => [longitude, latitude];

const linesOf = ({ legs }: Itinerary, rank: number, whole: Itinerary, step?: number): readonly Line[] =>
  legs.map(({ mode, path, ride }, index) => ({
    type: 'Feature',
    properties: {
      rank,
      index,
      faded: step !== undefined && index !== step,
      dotted: mode === 'walk' && whole.legs.some(ridden),
      color: ride === undefined ? ROUTE_BLUE : `#${ride.line.color}`,
      edge: edgeOf(ride),
      ridden: ride !== undefined
    },
    geometry: { type: 'LineString', coordinates: roundedCorners(path).map(positionOf) }
  }));

const endsOf = ({ chosen, step }: RoutesOnMap): readonly End[] => {
  const leg = step === undefined ? undefined : chosen.legs[step];
  return [leg?.path[0], leg?.path.at(-1)].flatMap((end) =>
    leg === undefined || end === undefined
      ? []
      : [
          {
            type: 'Feature',
            properties: { color: stepColourOf(leg) },
            geometry: { type: 'Point', coordinates: positionOf(end) }
          }
        ]
  );
};

const sourceOf = ({ chosen, whole = chosen, others, step }: RoutesOnMap): SourceSpecification => ({
  type: 'geojson',
  data: {
    type: 'FeatureCollection',
    features: [...others.flatMap(({ rank, route }) => linesOf(route, rank, route)), ...linesOf(chosen, NOT_CHOSEN, whole, step)]
  }
});

const endsSourceOf = (routes: RoutesOnMap): SourceSpecification => ({
  type: 'geojson',
  data: { type: 'FeatureCollection', features: endsOf(routes) }
});

const OPACITY: ExpressionSpecification = ['case', ['get', 'faded'], FADED_OPACITY, 1];

const ROUND = { 'line-join': 'round', 'line-cap': 'round' } as const;

const CHOSEN: FilterSpecification = ['==', ['get', 'rank'], NOT_CHOSEN];

const PLAIN: FilterSpecification = ['all', CHOSEN, ['!', ['get', 'dotted']]];

const OTHER: FilterSpecification = ['!=', ['get', 'rank'], NOT_CHOSEN];

const widthOf = ({ far, near }: Widths): ExpressionSpecification => [
  'interpolate',
  ['exponential', WIDENING],
  ['zoom'],
  FAR_ZOOM,
  far,
  NEAR_ZOOM,
  near
];

const lineLayer = (
  id: string,
  filter: FilterSpecification,
  paint: NonNullable<LineLayerSpecification['paint']>
): LayerSpecification => ({
  id,
  type: 'line',
  source: ROUTE_ID,
  filter,
  layout: ROUND,
  paint
});

const STEP_LAYER: LayerSpecification = {
  id: STEP_ID,
  type: 'circle',
  source: STEP_ID,
  paint: {
    'circle-radius': END_RADIUS,
    'circle-color': '#FFFFFF',
    'circle-stroke-color': ['get', 'color'],
    'circle-stroke-width': END_RING
  }
};

const layersIn = (palette: RoutePalette): readonly LayerSpecification[] => [
  lineLayer(OTHER_ID, OTHER, { 'line-color': HALOS[palette], 'line-width': widthOf(OTHER_RIM) }),
  lineLayer(OTHER_EDGE_ID, OTHER, { 'line-color': OTHER_EDGE_GREY, 'line-width': widthOf(OTHER_EDGE) }),
  lineLayer(OTHER_LINE_ID, OTHER, { 'line-color': OTHER_GREY, 'line-width': widthOf(OTHER_LINE) }),
  lineLayer(RIM_ID, PLAIN, {
    'line-color': ['case', ['get', 'ridden'], HALOS[palette], RIM_BLUE],
    'line-width': widthOf(RIM),
    'line-opacity': OPACITY
  }),
  lineLayer(EDGE_ID, PLAIN, { 'line-color': ['get', 'edge'], 'line-width': widthOf(EDGE), 'line-opacity': OPACITY }),
  lineLayer(ROUTE_ID, PLAIN, { 'line-color': ['get', 'color'], 'line-width': widthOf(LINE), 'line-opacity': OPACITY }),
  lineLayer(WALK_ID, ['all', CHOSEN, ['get', 'dotted']], {
    'line-color': WALK_GREY,
    'line-width': widthOf(DOTS),
    'line-dasharray': [0, DOT_GAP],
    'line-opacity': OPACITY
  }),
  STEP_LAYER
];

const routeLayers = (routes: RoutesOnMap, palette: RoutePalette): Promise<RouteLayers> =>
  Promise.resolve({
    sources: { [ROUTE_ID]: sourceOf(routes), [STEP_ID]: endsSourceOf(routes) },
    layers: layersIn(palette)
  });

export { type Line, type RouteLayers, type RoutePalette, type RoutesOnMap, routeLayers };
