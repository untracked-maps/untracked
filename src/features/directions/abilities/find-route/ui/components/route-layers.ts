import type { FilterSpecification, LayerSpecification, SourceSpecification } from 'maplibre-gl';
import type { Itinerary, Leg } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { OTHER_ROUTE_LAYER } from './other-route-at';

type RouteLayers = {
  readonly sources: Readonly<Record<string, SourceSpecification>>;
  readonly layers: readonly LayerSpecification[];
};

type RoutesOnMap = {
  readonly chosen: Itinerary;
  readonly others: readonly { readonly rank: number; readonly route: Itinerary }[];
};

type Line = {
  readonly type: 'Feature';
  readonly properties: { readonly rank: number; readonly dotted: boolean; readonly color: string; readonly casing: string };
  readonly geometry: { readonly type: 'LineString'; readonly coordinates: readonly (readonly [number, number])[] };
};

const ROUTE_ID = 'find-route';
const CASING_ID = 'find-route-casing';
const WALK_ID = 'find-route-walk';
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

const ridden = (leg: Leg): boolean => leg.mode === 'transit' || leg.rental !== undefined;

const positionOf = ({ longitude, latitude }: Coordinates): readonly [number, number] => [longitude, latitude];

const linesOf = ({ legs }: Itinerary, rank: number): readonly Line[] =>
  legs.map(({ mode, path, ride }) => ({
    type: 'Feature',
    properties: {
      rank,
      dotted: mode === 'walk' && legs.some(ridden),
      color: ride === undefined ? ROUTE_BLUE : `#${ride.line.color}`,
      casing: ride === undefined ? RELIEF_BLUE : LINE_CASING
    },
    geometry: { type: 'LineString', coordinates: path.map(positionOf) }
  }));

const sourceOf = ({ chosen, others }: RoutesOnMap): SourceSpecification => ({
  type: 'geojson',
  data: {
    type: 'FeatureCollection',
    features: [...others.flatMap(({ rank, route }) => linesOf(route, rank)), ...linesOf(chosen, NOT_CHOSEN)]
  }
});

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
    paint: { 'line-color': ['get', 'casing'], 'line-width': CASING_WIDTH }
  },
  {
    id: ROUTE_ID,
    type: 'line',
    source: ROUTE_ID,
    filter: PLAIN,
    layout: ROUND,
    paint: { 'line-color': ['get', 'color'], 'line-width': LINE_WIDTH }
  },
  {
    id: WALK_ID,
    type: 'line',
    source: ROUTE_ID,
    filter: ['all', CHOSEN, ['get', 'dotted']],
    layout: ROUND,
    paint: { 'line-color': WALK_GREY, 'line-width': DOT_WIDTH, 'line-dasharray': [DOT_LENGTH, DOT_GAP] }
  }
];

const routeLayers = (routes: RoutesOnMap): Promise<RouteLayers> =>
  Promise.resolve({ sources: { [ROUTE_ID]: sourceOf(routes) }, layers: LAYERS });

export { type Line, type RouteLayers, type RoutesOnMap, routeLayers };
