import { Map as MapLibreMap, type StyleSpecification, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { describe, expect, it, onTestFinished } from 'vitest';
import { otherRouteAt } from './other-route-at';

const MIDDLE = { x: 200, y: 150 };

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
