import { Map as MapLibreMap, type StyleSpecification, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { BehaviorSubject, type Observable, of } from 'rxjs';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { dimmedLayersOverlay } from './dimmed-layers-overlay';

const STYLE: StyleSpecification = {
  version: 8,
  sources: { dots: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } } },
  layers: [
    { id: 'names', type: 'symbol', source: 'dots' },
    { id: 'station', type: 'symbol', source: 'dots' }
  ]
};

const drawnOn = async (dimmed$: Observable<boolean>): Promise<{ readonly map: MapLibreMap; readonly stop: () => void }> => {
  setWorkerUrl(workerUrl);
  const holder = document.body.appendChild(document.createElement('section'));
  holder.style.cssText = 'width: 200px; height: 200px';
  const map = new MapLibreMap({ container: holder, style: STYLE, center: [0, 0], zoom: 13 });
  await map.once('load');
  const subscription = dimmedLayersOverlay(dimmed$, ['station', 'dots'])(map).subscribe();
  onTestFinished(() => {
    subscription.unsubscribe();
    map.remove();
    holder.remove();
  });
  return { map, stop: () => subscription.unsubscribe() };
};

describe('the layers dimmed on the map', () => {
  it('dim their icons while asked', async () => {
    const { map } = await drawnOn(of(true));

    expect(map.getPaintProperty('station', 'icon-opacity')).toBe(0.35);
  });

  it('dim their texts while asked', async () => {
    const { map } = await drawnOn(of(true));

    expect(map.getPaintProperty('station', 'text-opacity')).toBe(0.35);
  });

  it('leave the other layers', async () => {
    const { map } = await drawnOn(of(true));

    expect(map.getPaintProperty('names', 'text-opacity')).toBeUndefined();
  });

  it('show fully again once no longer dimmed', async () => {
    const dimmed$ = new BehaviorSubject(true);
    const { map } = await drawnOn(dimmed$);
    dimmed$.next(false);

    expect(map.getPaintProperty('station', 'text-opacity')).toBeUndefined();
  });

  it('show fully again once the overlay stops', async () => {
    const { map, stop } = await drawnOn(of(true));
    stop();

    expect(map.getPaintProperty('station', 'icon-opacity')).toBeUndefined();
  });

  it('dim a layer added later', async () => {
    const { map } = await drawnOn(of(true));
    map.addLayer({ id: 'dots', type: 'symbol', source: 'dots' });

    await vi.waitFor(() => expect(map.getPaintProperty('dots', 'icon-opacity')).toBe(0.35));
  });
});
