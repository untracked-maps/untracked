import { Map as MapLibreMap, MapMouseEvent, type StyleSpecification, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { describe, expect, it, onTestFinished } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import { bubblesOnMap } from './route-bubbles';
import type { Line } from './route-layers';

const MIDDLE = { x: 200, y: 150 };

const legLine = (index: number, longitude: number): Line => ({
  type: 'Feature',
  properties: { rank: -1, index, faded: false, dotted: false, color: '#1F66E5', edge: '#3F86F6', ridden: false },
  geometry: {
    type: 'LineString',
    coordinates: [
      [longitude, -0.01],
      [longitude, 0.01]
    ]
  }
});

const TWO_LEGS: StyleSpecification = {
  version: 8,
  sources: {
    'find-route': { type: 'geojson', data: { type: 'FeatureCollection', features: [legLine(0, -0.002), legLine(1, 0)] } }
  },
  layers: [{ id: 'find-route', type: 'line', source: 'find-route' }]
};

const ROUTE: Itinerary = {
  departure: new Date(2026, 11, 7, 14, 0),
  arrival: new Date(2026, 11, 7, 14, 20),
  distance: 2000,
  legs: [
    {
      mode: 'walk',
      path: [
        { longitude: -0.002, latitude: 0 },
        { longitude: 0, latitude: 0 }
      ]
    }
  ]
};

const OPENED: Extract<Directions, { readonly kind: 'routed' }> = {
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  mode: 'transit',
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: { longitude: 0, latitude: 0 } } },
  routes: { transit: ROUTE },
  fastest: false,
  others: [],
  proposals: [{ rank: 0, route: ROUTE, departures: [ROUTE] }],
  detail: true
};

const drawnMap = async (): Promise<MapLibreMap> => {
  setWorkerUrl(workerUrl);
  const container = document.body.appendChild(document.createElement('div'));
  container.setAttribute('style', 'inline-size: 400px; block-size: 300px');
  const map = new MapLibreMap({ container, style: TWO_LEGS, center: [0, 0], zoom: 15 });
  onTestFinished(() => {
    map.remove();
    container.remove();
  });
  await map.once('idle');
  return map;
};

const framedAfterTouch = async (directions: Directions, x: number, taken = false): Promise<readonly (number | undefined)[]> => {
  const map = await drawnMap();
  const framed: (number | undefined)[] = [];
  const shown = bubblesOnMap(map, directions, {
    onChoose: () => undefined,
    onStep: (step) => {
      framed.push(step);
    },
    takenAt: () => taken
  }).subscribe();
  onTestFinished(() => shown.unsubscribe());
  const { left, top } = map.getContainer().getBoundingClientRect();
  map.fire(new MapMouseEvent('click', map, new MouseEvent('click', { clientX: left + MIDDLE.x + x, clientY: top + MIDDLE.y })));
  return framed;
};

describe('a step touched on the map', () => {
  it('frames the leg under the finger while the detail is open', async () => {
    expect(await framedAfterTouch(OPENED, 0)).toEqual([1]);
  });

  it('frames the whole trip from a touch beside the route', async () => {
    expect(await framedAfterTouch(OPENED, 150)).toEqual([undefined]);
  });

  it('frames nothing while the detail is closed', async () => {
    const { detail: _, ...closed } = OPENED;
    expect(await framedAfterTouch(closed, 0)).toEqual([]);
  });

  it('frames nothing when something above the route takes the touch', async () => {
    expect(await framedAfterTouch(OPENED, 0, true)).toEqual([]);
  });
});
