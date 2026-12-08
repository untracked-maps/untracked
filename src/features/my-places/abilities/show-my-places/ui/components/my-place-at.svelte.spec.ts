import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { describe, expect, it, onTestFinished } from 'vitest';
import { myPlaceAt } from './my-place-at';

const CENTRE = { x: 160, y: 120 };

const blankMap = async (): Promise<MapLibreMap> => {
  setWorkerUrl(workerUrl);
  const frame = document.body.appendChild(document.createElement('article'));
  frame.setAttribute('style', 'inline-size: 320px; block-size: 240px');
  const blank = new MapLibreMap({ container: frame, style: { version: 8, sources: {}, layers: [] }, center: [0, 0], zoom: 15 });
  onTestFinished(() => {
    blank.remove();
    frame.remove();
  });
  await blank.once('load');
  return blank;
};

const mapOfMine = async (id: string): Promise<MapLibreMap> => {
  const mine = await blankMap();
  const idle = mine.once('idle');
  mine.addImage('square', new ImageData(20, 20));
  mine.addSource('my-places', {
    type: 'geojson',
    data: { type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] }, properties: { id } }
  });
  mine.addLayer({ id: 'my-places', type: 'symbol', source: 'my-places', layout: { 'icon-image': 'square' } });
  await idle;
  return mine;
};

describe('one of my places touched', () => {
  it('is the place under the finger', async () => {
    expect(myPlaceAt(await mapOfMine('palais'), CENTRE)?.id).toBe('palais');
  });

  it('is none away from every place', async () => {
    expect(myPlaceAt(await mapOfMine('palais'), { x: 5, y: 5 })).toBeUndefined();
  });

  it('is none before my places are drawn', async () => {
    expect(myPlaceAt(await blankMap(), CENTRE)).toBeUndefined();
  });
});
