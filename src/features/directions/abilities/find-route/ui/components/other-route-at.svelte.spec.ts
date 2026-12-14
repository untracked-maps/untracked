import { Map as MapLibreMap, type StyleSpecification, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { describe, expect, it, onTestFinished } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import { legAt, otherRouteAt, routeClaims } from './other-route-at';

const MIDDLE = { x: 200, y: 150 };

const lineOf = (properties: Readonly<Record<string, number>>): StyleSpecification['sources'][string] => ({
  type: 'geojson',
  data: {
    type: 'Feature',
    properties,
    geometry: {
      type: 'LineString',
      coordinates: [
        [0, -0.01],
        [0, 0.01]
      ]
    }
  }
});

const LEG: StyleSpecification = {
  version: 8,
  sources: { 'find-route': lineOf({ rank: -1, index: 1 }) },
  layers: [{ id: 'find-route', type: 'line', source: 'find-route' }]
};

const NORTHWARD: StyleSpecification = {
  version: 8,
  sources: {
    'find-route': {
      type: 'geojson',
      data: {
        type: 'Feature',
        properties: { rank: 2 },
        geometry: {
          type: 'LineString',
          coordinates: [
            [0, -0.01],
            [0, 0.01]
          ]
        }
      }
    }
  },
  layers: [{ id: 'find-route-other', type: 'line', source: 'find-route' }]
};

const drawnMap = async (style: StyleSpecification): Promise<MapLibreMap> => {
  setWorkerUrl(workerUrl);
  const container = document.createElement('div');
  container.style.cssText = 'inline-size: 400px; block-size: 300px';
  document.body.append(container);
  const map = new MapLibreMap({ container, style, center: [0, 0], zoom: 15 });
  onTestFinished(() => container.remove());
  onTestFinished(() => map.remove());
  await map.once('idle');
  return map;
};

const touchedAt = async (x: number): Promise<number | undefined> =>
  otherRouteAt(await drawnMap(NORTHWARD), { x: MIDDLE.x + x, y: MIDDLE.y });

describe('the other route touched', () => {
  it('is the rank of the route under the finger', async () => {
    expect(await touchedAt(0)).toBe(2);
  });

  it('takes in a touch 12 px from the route', async () => {
    expect(await touchedAt(12)).toBe(2);
  });

  it('leaves out a touch more than 12 px from the route', async () => {
    expect(await touchedAt(-13)).toBeUndefined();
  });

  it('is none while the other routes are not on the map', async () => {
    expect(otherRouteAt(await drawnMap({ version: 8, sources: {}, layers: [] }), MIDDLE)).toBeUndefined();
  });
});

const ROUTE: Itinerary = {
  departure: new Date(0),
  arrival: new Date(0),
  distance: 2000,
  legs: [
    {
      mode: 'walk',
      path: [
        { longitude: 0, latitude: -0.01 },
        { longitude: 0, latitude: 0.01 }
      ]
    }
  ]
};

const OPENED: Extract<Directions, { readonly kind: 'routed' }> = {
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['bus'],
  mode: 'transit',
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: { longitude: 0, latitude: 0.01 } } },
  routes: { transit: ROUTE },
  fastest: false,
  others: [],
  proposals: [{ rank: 0, route: ROUTE, departures: [ROUTE] }],
  detail: true
};

const BESIDE = { x: MIDDLE.x + 100, y: MIDDLE.y };

describe('the leg touched', () => {
  it('is the index of the leg of the route chosen under the finger', async () => {
    expect(legAt(await drawnMap(LEG), MIDDLE)).toBe(1);
  });

  it('is none beside the route', async () => {
    expect(legAt(await drawnMap(LEG), BESIDE)).toBeUndefined();
  });
});

describe('a touch the route keeps from the rest of the map', () => {
  it('lands on another route', async () => {
    expect(routeClaims({ kind: 'closed' }, await drawnMap(NORTHWARD), MIDDLE)).toBe(true);
  });

  it('lands on a leg while the detail is open', async () => {
    expect(routeClaims(OPENED, await drawnMap(LEG), MIDDLE)).toBe(true);
  });

  it('lands anywhere while a step is framed', async () => {
    expect(routeClaims({ ...OPENED, step: 0 }, await drawnMap(LEG), BESIDE)).toBe(true);
  });

  it('is not a touch beside the route while the whole trip is shown', async () => {
    expect(routeClaims(OPENED, await drawnMap(LEG), BESIDE)).toBe(false);
  });

  it('is not a touch on a leg while the detail is closed', async () => {
    const { detail: _, ...closed } = OPENED;
    expect(routeClaims(closed, await drawnMap(LEG), MIDDLE)).toBe(false);
  });
});
