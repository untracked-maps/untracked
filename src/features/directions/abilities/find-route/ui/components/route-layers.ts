import type { LayerSpecification, SourceSpecification } from 'maplibre-gl';
import type { Itinerary } from '../../domain/itinerary';

type RouteLayers = {
  readonly sources: Readonly<Record<string, SourceSpecification>>;
  readonly layers: readonly LayerSpecification[];
};

const ROUTE_ID = 'find-route';
const CASING_ID = 'find-route-casing';
const WALK_ID = 'find-route-walk';
const ROUTE_BLUE = '#1F66E5';
const RELIEF_BLUE = '#7FAEF2';
const WALK_GREY = '#6F7A88';
const LINE_WIDTH = 6;
const CASING_WIDTH = 9;
const DOT_WIDTH = 4;
const DOT_LENGTH = 0.1;
const DOT_GAP = 1.6;

const sourceOf = ({ legs }: Itinerary): SourceSpecification => ({
  type: 'geojson',
  data: {
    type: 'FeatureCollection',
    features: legs.map(({ mode, path }) => ({
      type: 'Feature',
      properties: { dotted: mode === 'walk' && legs.some((leg) => leg.mode === 'transit') },
      geometry: { type: 'LineString', coordinates: path.map(({ longitude, latitude }) => [longitude, latitude]) }
    }))
  }
});

const ROUND = { 'line-join': 'round', 'line-cap': 'round' } as const;

const LAYERS: readonly LayerSpecification[] = [
  {
    id: CASING_ID,
    type: 'line',
    source: ROUTE_ID,
    filter: ['!', ['get', 'dotted']],
    layout: ROUND,
    paint: { 'line-color': RELIEF_BLUE, 'line-width': CASING_WIDTH }
  },
  {
    id: ROUTE_ID,
    type: 'line',
    source: ROUTE_ID,
    filter: ['!', ['get', 'dotted']],
    layout: ROUND,
    paint: { 'line-color': ROUTE_BLUE, 'line-width': LINE_WIDTH }
  },
  {
    id: WALK_ID,
    type: 'line',
    source: ROUTE_ID,
    filter: ['get', 'dotted'],
    layout: ROUND,
    paint: { 'line-color': WALK_GREY, 'line-width': DOT_WIDTH, 'line-dasharray': [DOT_LENGTH, DOT_GAP] }
  }
];

const routeLayers = (route: Itinerary): Promise<RouteLayers> =>
  Promise.resolve({ sources: { [ROUTE_ID]: sourceOf(route) }, layers: LAYERS });

export { type RouteLayers, routeLayers };
