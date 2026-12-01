import { Map as MapLibreMap, type StyleSpecification, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { BehaviorSubject, type Observable, of } from 'rxjs';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { hiddenLayersOverlay } from './hidden-layers-overlay';

const STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [
    { id: 'land', type: 'background' },
    { id: 'station', type: 'background' }
  ]
};

const loadedMap = async (): Promise<MapLibreMap> => {
  setWorkerUrl(workerUrl);
  const holder = document.createElement('section');
  holder.style.cssText = 'width: 200px; height: 200px';
  document.body.append(holder);
  const loaded = new MapLibreMap({ container: holder, style: STYLE, center: [0, 0], zoom: 13 });
  onTestFinished(() => {
    loaded.remove();
    holder.remove();
  });
  await loaded.once('load');
  return loaded;
};

const drawnOn = (map: MapLibreMap, hidden$: Observable<boolean>): (() => void) => {
  const subscription = hiddenLayersOverlay(hidden$, ['station', 'exits'])(map).subscribe();
  onTestFinished(() => subscription.unsubscribe());
  return () => subscription.unsubscribe();
};

describe('the layers hidden on the map', () => {
  it('are hidden while asked', async () => {
    const map = await loadedMap();
    drawnOn(map, of(true));

    expect(map.getLayoutProperty('station', 'visibility')).toBe('none');
  });

  it('leave the other layers', async () => {
    const map = await loadedMap();
    drawnOn(map, of(true));

    expect(map.getLayoutProperty('land', 'visibility')).toBeUndefined();
  });

  it('show again once no longer hidden', async () => {
    const map = await loadedMap();
    const hidden$ = new BehaviorSubject(true);
    drawnOn(map, hidden$);
    hidden$.next(false);

    expect(map.getLayoutProperty('station', 'visibility')).toBe('visible');
  });

  it('show again once the overlay stops', async () => {
    const map = await loadedMap();
    drawnOn(map, of(true))();

    expect(map.getLayoutProperty('station', 'visibility')).toBe('visible');
  });

  it('stay hidden on a new style of the map', async () => {
    const map = await loadedMap();
    drawnOn(map, of(true));
    const restyled = map.once('style.load');
    map.setStyle({ ...STYLE, layers: [{ id: 'station', type: 'background' }] }, { diff: false });
    await restyled;

    await vi.waitFor(() => expect(map.getLayoutProperty('station', 'visibility')).toBe('none'));
  });
});
