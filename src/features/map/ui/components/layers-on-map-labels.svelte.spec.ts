import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { firstValueFrom, of, type Subscription, timer } from 'rxjs';
import { describe, expect, it, onTestFinished } from 'vitest';
import { layersOverlay } from './layers-on-map';

type MapLayers = Awaited<ReturnType<Parameters<typeof layersOverlay>[1]>>;

const EMPTY_SOURCE = { type: 'geojson', data: { type: 'FeatureCollection', features: [] } } as const;

const NAMES = { id: 'names', type: 'symbol', source: 'streets' } as const;

const LABELLED: MapLayers = {
  sources: { transit: EMPTY_SOURCE },
  layers: [
    { id: 'lines', type: 'line', source: 'transit' },
    { id: 'numbers', type: 'symbol', source: 'transit', layout: { 'icon-image': 'badge' } }
  ],
  pictures: { badge: { width: 1, height: 1, data: new Uint8ClampedArray(4) } }
};

const ROUTE: MapLayers = { sources: { route: EMPTY_SOURCE }, layers: [{ id: 'route', type: 'line', source: 'route' }] };

const drawnOn = async (map: MapLibreMap, layers: MapLayers): Promise<Subscription> => {
  const drawing = layersOverlay(of(layers), async (drawn) => drawn)(map).subscribe();
  await firstValueFrom(timer(0));
  return drawing;
};

const labelledMap = async (): Promise<{ readonly map: MapLibreMap; readonly drawing: Subscription }> => {
  setWorkerUrl(workerUrl);
  const container = document.body.appendChild(document.createElement('div'));
  const map = new MapLibreMap({ container, style: { version: 8, sources: { streets: EMPTY_SOURCE }, layers: [NAMES] } });
  onTestFinished(() => map.remove());
  await map.once('load');
  return { map, drawing: await drawnOn(map, LABELLED) };
};

describe('layers overlay, with labels of its own', () => {
  it('gives the map their pictures', async () => {
    const { map } = await labelledMap();

    expect(map.hasImage('badge')).toBe(true);
  });

  it('gives the map their pictures again when it changes its style', async () => {
    const { map } = await labelledMap();

    const restyled = map.once('style.load');
    map.setStyle({ version: 8, sources: {}, layers: [{ id: 'water', type: 'background' }] });
    await restyled;

    expect(map.hasImage('badge')).toBe(true);
  });

  it('draws them again after a stop', async () => {
    const { map, drawing } = await labelledMap();
    drawing.unsubscribe();

    await drawnOn(map, LABELLED);

    expect(map.getLayersOrder()).toStrictEqual(['lines', 'numbers', 'names']);
  });

  it('lets a route drawn later go above them', async () => {
    const { map } = await labelledMap();

    await drawnOn(map, ROUTE);

    expect(map.getLayersOrder()).toStrictEqual(['lines', 'numbers', 'route', 'names']);
  });
});
