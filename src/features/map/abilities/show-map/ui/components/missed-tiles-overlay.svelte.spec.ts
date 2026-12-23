import { type LayerSpecification, Map as MapLibreMap, type SourceSpecification, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { firstValueFrom, fromEvent, Subject, take, timer, toArray } from 'rxjs';
import { describe, expect, it, onTestFinished } from 'vitest';
import { missedTilesOverlay } from './missed-tiles-overlay';

const MISSED = 'http://localhost:1/{z}/{x}/{y}';

const PHOTOS: SourceSpecification = { type: 'raster', tiles: [MISSED], tileSize: 256, maxzoom: 0 };

const STREETS: SourceSpecification = { type: 'vector', tiles: [MISSED], maxzoom: 0 };

const ON_PHOTOS: LayerSpecification = { id: 'drawn', type: 'raster', source: 'tiles' };

const ON_STREETS: LayerSpecification = { id: 'drawn', type: 'line', source: 'tiles', 'source-layer': 'roads' };

const mapOf = (tiles: SourceSpecification, layer: LayerSpecification): MapLibreMap => {
  setWorkerUrl(workerUrl);
  const container = document.createElement('div');
  container.style.cssText = 'inline-size: 256px; block-size: 256px';
  document.body.append(container);
  const map = new MapLibreMap({ container, zoom: 0, style: { version: 8, sources: { tiles }, layers: [layer] } });
  onTestFinished(() => {
    map.remove();
    container.remove();
  });
  return map;
};

const withReturns = (map: MapLibreMap): Subject<void> => {
  const returns = new Subject<void>();
  const subscription = missedTilesOverlay(returns)(map).subscribe();
  onTestFinished(() => subscription.unsubscribe());
  return returns;
};

describe('missed tiles overlay', () => {
  it.each([
    ['streets', STREETS, ON_STREETS],
    ['photos', PHOTOS, ON_PHOTOS]
  ])('asks again for the tiles of the %s the map missed', async (_, source, layer) => {
    const map = mapOf(source, layer);
    const returns = withReturns(map);
    const failures = firstValueFrom(fromEvent(map, 'error').pipe(take(2), toArray()));
    await firstValueFrom(fromEvent(map, 'error'));
    returns.next();

    expect(await failures).toHaveLength(2);
  });

  it('asks again a little later for the tiles that failed once more', async () => {
    const map = mapOf(STREETS, ON_STREETS);
    const returns = withReturns(map);
    const failures = firstValueFrom(fromEvent(map, 'error').pipe(take(3), toArray()));
    await firstValueFrom(fromEvent(map, 'error'));
    returns.next();

    expect(await failures).toHaveLength(3);
  });

  it('forgets the tiles of a source the map no longer has', async () => {
    const map = mapOf(STREETS, ON_STREETS);
    const returns = withReturns(map);
    await firstValueFrom(fromEvent(map, 'error'));
    map.removeLayer('drawn').removeSource('tiles');
    returns.next();
    await firstValueFrom(timer(0));

    expect(map.getSource('tiles')).toBeUndefined();
  });
});
