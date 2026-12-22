import { type GeoJSONSource, Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { firstValueFrom, of, ReplaySubject, timer } from 'rxjs';
import { describe, expect, it, onTestFinished } from 'vitest';
import { layersOverlay } from './layers-on-map';

type Data = { readonly type: 'FeatureCollection'; readonly features: Point[] };

type Point = {
  readonly type: 'Feature';
  readonly geometry: { readonly type: 'Point'; readonly coordinates: [number, number] };
  readonly properties: { readonly name: string };
};

const dataNaming = (name: string): Data => ({
  type: 'FeatureCollection',
  features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] }, properties: { name } }]
});

const updatedMap = async (updates: ReplaySubject<Data>): Promise<MapLibreMap> => {
  setWorkerUrl(workerUrl);
  const container = document.body.appendChild(document.createElement('div'));
  const map = new MapLibreMap({ container, style: { version: 8, sources: {}, layers: [] } });
  onTestFinished(() => map.remove());
  await map.once('load');
  const layers = async (): Promise<Awaited<ReturnType<Parameters<typeof layersOverlay>[1]>>> => ({
    sources: { lanes: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } } },
    layers: [{ id: 'lanes', type: 'circle', source: 'lanes' }],
    updates: { lanes: updates }
  });
  layersOverlay(of(true), layers)(map).subscribe();
  await firstValueFrom(timer(0));
  return map;
};

const dataOn = async (map: MapLibreMap): Promise<unknown> => map.getSource<GeoJSONSource>('lanes')?.getData();

describe('layers overlay, with data that comes later', () => {
  it('draws the data as it comes', async () => {
    const updates = new ReplaySubject<Data>(1);
    const map = await updatedMap(updates);

    updates.next(dataNaming('one'));

    expect(await dataOn(map)).toMatchObject(dataNaming('one'));
  });

  it('draws the last data again when the map changes its style', async () => {
    const updates = new ReplaySubject<Data>(1);
    const map = await updatedMap(updates);
    updates.next(dataNaming('one'));

    const restyled = map.once('style.load');
    map.setStyle({ version: 8, sources: {}, layers: [{ id: 'water', type: 'background' }] });
    await restyled;

    expect(await dataOn(map)).toMatchObject(dataNaming('one'));
  });
});
