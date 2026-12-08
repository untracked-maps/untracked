import { Map as MapLibreMap, type StyleSpecification, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { describe, expect, it, onTestFinished } from 'vitest';
import { categoryPinAt } from './category-pin-at';

const MIDDLE = { x: 200, y: 150 };

const pinsAt = (ids: readonly string[]): StyleSpecification => ({
  version: 8,
  sources: {
    'category-pins': {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: ids.map((id, rank) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { id, rank }
        }))
      }
    }
  },
  layers: [
    {
      id: 'category-pins',
      type: 'symbol',
      source: 'category-pins',
      layout: { 'icon-image': 'pin', 'icon-allow-overlap': true, 'symbol-sort-key': ['-', ['get', 'rank']] }
    }
  ]
});

const PIN_SIZE = 24;

const drawnMap = async (style: StyleSpecification): Promise<MapLibreMap> => {
  setWorkerUrl(workerUrl);
  const holder = document.createElement('section');
  holder.style.cssText = 'width: 400px; height: 300px';
  document.body.append(holder);
  const drawn = new MapLibreMap({ container: holder, style, center: [0, 0], zoom: 15 });
  onTestFinished(() => {
    drawn.remove();
    holder.remove();
  });
  await drawn.once('style.load');
  drawn.addImage('pin', new ImageData(PIN_SIZE, PIN_SIZE));
  await drawn.once('idle');
  return drawn;
};

describe('the pin of a category touched', () => {
  it('is the pin under the finger', async () => {
    expect(categoryPinAt(await drawnMap(pinsAt(['chez-camille'])), MIDDLE)?.id).toBe('chez-camille');
  });

  it('is the first of the list where pins overlap', async () => {
    expect(categoryPinAt(await drawnMap(pinsAt(['chez-camille', 'chez-paul'])), MIDDLE)?.id).toBe('chez-camille');
  });

  it('is none away from every pin', async () => {
    expect(categoryPinAt(await drawnMap(pinsAt(['chez-camille'])), { x: 20, y: 20 })).toBeUndefined();
  });

  it('is none while no category is chosen', async () => {
    expect(categoryPinAt(await drawnMap({ version: 8, sources: {}, layers: [] }), MIDDLE)).toBeUndefined();
  });
});
