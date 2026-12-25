import type { ExpressionSpecification, FilterSpecification, LayerSpecification, SourceSpecification } from 'maplibre-gl';
import type { Itinerary, Leg } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { OTHER_ROUTE_LAYER } from './other-route-at';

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

type Line = {
  readonly type: 'Feature';
  readonly properties: {
    readonly rank: number;
    readonly index: number;
    readonly faded: boolean;
    readonly dotted: boolean;
    readonly color: string;
    readonly casing: string;
  };
  readonly geometry: { readonly type: 'LineString'; readonly coordinates: readonly (readonly [number, number])[] };
};

type End = {
  readonly type: 'Feature';
  readonly properties: Readonly<Record<string, never>>;
  readonly geometry: { readonly type: 'Point'; readonly coordinates: readonly [number, number] };
};

const ROUTE_ID = 'find-route';
const CASING_ID = 'find-route-casing';
const WALK_ID = 'find-route-walk';
const STEP_ID = 'find-route-step';
const OTHER_ID = OTHER_ROUTE_LAYER;
const ROUTE_BLUE = '#1F66E5';
const LINE_CASING = '#FFFFFF';
const RELIEF_BLUE = '#7FAEF2';
const WALK_GREY = '#6F7A88';
const OTHER_GREY = '#A3ADBA';
const LINE_WIDTH = 6;
const CASING_WIDTH = 9;
const DOT_WIDTH = 4;
const DOT_LENGTH = 0.1;
const DOT_GAP = 1.6;
const NOT_CHOSEN = -1;
const FADED_OPACITY = 0.3;
const END_RADIUS = 6;
const END_STROKE = 3;
const END_INK = '#1F2023';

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
      casing: ride === undefined ? RELIEF_BLUE : LINE_CASING
    },
    geometry: { type: 'LineString', coordinates: path.map(positionOf) }
  }));

const endsOf = ({ chosen, step }: RoutesOnMap): readonly End[] => {
  const path = step === undefined ? [] : (chosen.legs[step]?.path ?? []);
  return [path[0], path.at(-1)].flatMap((end) =>
    end === undefined ? [] : [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: positionOf(end) } }]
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

const LAYERS: readonly LayerSpecification[] = [
  {
    id: OTHER_ID,
    type: 'line',
    source: ROUTE_ID,
    filter: ['!=', ['get', 'rank'], NOT_CHOSEN],
    layout: ROUND,
    paint: { 'line-color': OTHER_GREY, 'line-width': LINE_WIDTH }
  },
  {
    id: CASING_ID,
    type: 'line',
    source: ROUTE_ID,
    filter: PLAIN,
    layout: ROUND,
    paint: { 'line-color': ['get', 'casing'], 'line-width': CASING_WIDTH, 'line-opacity': OPACITY }
  },
  {
    id: ROUTE_ID,
    type: 'line',
    source: ROUTE_ID,
    filter: PLAIN,
    layout: ROUND,
    paint: { 'line-color': ['get', 'color'], 'line-width': LINE_WIDTH, 'line-opacity': OPACITY }
  },
  {
    id: WALK_ID,
    type: 'line',
    source: ROUTE_ID,
    filter: ['all', CHOSEN, ['get', 'dotted']],
    layout: ROUND,
    paint: {
      'line-color': WALK_GREY,
      'line-width': DOT_WIDTH,
      'line-dasharray': [DOT_LENGTH, DOT_GAP],
      'line-opacity': OPACITY
    }
  },
  {
    id: STEP_ID,
    type: 'circle',
    source: STEP_ID,
    paint: {
      'circle-radius': END_RADIUS,
      'circle-color': LINE_CASING,
      'circle-stroke-color': END_INK,
      'circle-stroke-width': END_STROKE
    }
  }
];

const routeLayers = (routes: RoutesOnMap): Promise<RouteLayers> =>
  Promise.resolve({ sources: { [ROUTE_ID]: sourceOf(routes), [STEP_ID]: endsSourceOf(routes) }, layers: LAYERS });

export { type Line, type RouteLayers, type RoutesOnMap, routeLayers };
