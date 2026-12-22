import { type GeoJSONSourceSpecification, Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { of } from 'rxjs';
import { describe, expect, it, onTestFinished } from 'vitest';
import { bikeStationAt, bikeStationsAboveAll, loadBikeStationsLayers } from './bike-stations-on-map';

type Point = readonly [number, number];

type Station = Extract<GeoJSONSourceSpecification['data'], { readonly type: 'FeatureCollection' }>['features'][number];

const MIDDLE = { x: 200, y: 150 };

const shownMap = (): Promise<MapLibreMap> => {
  setWorkerUrl(workerUrl);
  const container = document.body.appendChild(document.createElement('div'));
  container.setAttribute('style', 'inline-size: 400px; block-size: 300px');
  const map = new MapLibreMap({ container, style: { version: 8, sources: {}, layers: [] }, center: [0, 0], zoom: 15 });
  onTestFinished(() => {
    map.remove();
    container.remove();
  });
  return map.once('style.load').then(() => map);
};

const stationOn =
  (map: MapLibreMap) =>
  ([id, [x, y]]: readonly [string, Point]): Station => {
    const { lng, lat } = map.unproject([MIDDLE.x + x, MIDDLE.y + y]);
    return { type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties: { id } };
  };

const mapWith = async (stations: Readonly<Record<string, Point>>): Promise<MapLibreMap> => {
  const map = await shownMap();
  const features = Object.entries(stations).map(stationOn(map));
  map
    .addImage('dot', { width: 10, height: 10, data: new Uint8Array(400).fill(255) })
    .addSource('bike-stations', { type: 'geojson', data: { type: 'FeatureCollection', features } })
    .addLayer({ id: 'bike-stations', type: 'symbol', source: 'bike-stations', layout: { 'icon-image': 'dot' } });
  await map.once('idle');
  return map;
};

describe('the bike station touched', () => {
  it.each([
    ['on its dot', 0, 0, 'rivoli'],
    ['ten pixels off its dot', 0, -20, 'rivoli']
  ])('is found by a touch %s', async (_, x, y, found) => {
    const map = await mapWith({ rivoli: [0, 0] });
    expect(bikeStationAt(map, { x: MIDDLE.x + x, y: MIDDLE.y + y })).toBe(found);
  });

  it.each([
    ['beside it', 21, 0],
    ['at an angle', 16, 16]
  ])('is not found by a touch farther, %s', async (_, x, y) => {
    const map = await mapWith({ rivoli: [0, 0] });
    expect(bikeStationAt(map, { x: MIDDLE.x + x, y: MIDDLE.y + y })).toBeUndefined();
  });

  it('is the nearest of two', async () => {
    const map = await mapWith({ bastille: [-14, 0], rivoli: [10, 0] });
    expect(bikeStationAt(map, MIDDLE)).toBe('rivoli');
  });

  it('is none while the stations are not on the map', async () => {
    const map = await mapWith({ rivoli: [0, 0] });
    map.removeLayer('bike-stations');
    expect(bikeStationAt(map, MIDDLE)).toBeUndefined();
  });
});

describe('the layer of the bike stations', () => {
  it('goes back above a layer drawn later', async () => {
    const map = await mapWith({ rivoli: [0, 0] });
    const kept = bikeStationsAboveAll(map).subscribe();
    onTestFinished(() => kept.unsubscribe());
    map.addLayer({ id: 'route', type: 'background' });
    await map.once('idle');
    expect(map.getLayersOrder()).toEqual(['route', 'bike-stations']);
  });

  it('loads with the stations', async () => {
    const { layers } = await loadBikeStationsLayers(of([]));
    expect(layers.map(({ id }) => id)).toEqual(['bike-stations']);
  });
});
