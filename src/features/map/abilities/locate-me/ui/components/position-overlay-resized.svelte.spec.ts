import { LngLat, Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { NEVER, Subject } from 'rxjs';
import { describe, expect, it, onTestFinished } from 'vitest';
import type { LocateMeStatus } from '../../domain/locate-me';
import { positionOverlay } from './position-overlay';

const NOTRE_DAME = { longitude: 2.3499, latitude: 48.853 };
const LOUVRE = { longitude: 2.3376, latitude: 48.8606 };

type Located = {
  readonly map: MapLibreMap;
  readonly status$: Subject<LocateMeStatus>;
};

const mapSized = (width: number, height: number): MapLibreMap => {
  setWorkerUrl(workerUrl);
  const container = document.body.appendChild(document.createElement('div'));
  container.setAttribute('style', `inline-size: ${width}px; block-size: ${height}px`);
  onTestFinished(() => container.remove());
  return new MapLibreMap({ container, style: { version: 8, sources: {}, layers: [] }, center: [2.3522, 48.8566], zoom: 13 });
};

const flying = (): Located => {
  const map = mapSized(400, 300);
  const status$ = new Subject<LocateMeStatus>();
  const shown = positionOverlay(status$, NEVER)(map).subscribe();
  onTestFinished(() => {
    shown.unsubscribe();
    map.remove();
  });
  status$.next({ kind: 'located', move: 'flight', turn: 'kept', view: { center: NOTRE_DAME, zoom: 16 } });
  return { map, status$ };
};

const heightened = async (map: MapLibreMap, height: number): Promise<void> => {
  const resized = new Promise((resolve) => {
    map.once('resize', resolve);
  });
  map.getContainer().style.setProperty('block-size', `${height}px`);
  await resized;
};

const stilled = (map: MapLibreMap): Promise<void> => expect.poll(() => map.isMoving(), { timeout: 5000 }).toBe(false);

const metresFrom = (map: MapLibreMap, { longitude, latitude }: typeof NOTRE_DAME): number =>
  map.getCenter().distanceTo(new LngLat(longitude, latitude));

describe('a map whose size changes while it flies to the visitor', () => {
  it('ends centred on the visitor', async () => {
    const { map } = flying();
    await heightened(map, 500);
    await stilled(map);
    expect(metresFrom(map, NOTRE_DAME)).toBeLessThan(1);
  });

  it('ends centred on the visitor when its size changes twice', async () => {
    const { map } = flying();
    await heightened(map, 500);
    await heightened(map, 350);
    await stilled(map);
    expect(metresFrom(map, NOTRE_DAME)).toBeLessThan(1);
  });

  it('still zooms in to the level of the view', async () => {
    const { map } = flying();
    await heightened(map, 500);
    await stilled(map);
    expect(map.getZoom()).toBe(16);
  });
});

const metresOnceHeightened = async (map: MapLibreMap, place: typeof NOTRE_DAME): Promise<number> => {
  await heightened(map, 500);
  await stilled(map);
  return metresFrom(map, place);
};

describe('a map whose size changes after it flew to the visitor', () => {
  it('stays where the visitor moved it since', async () => {
    const { map } = flying();
    await stilled(map);
    map.jumpTo({ center: [LOUVRE.longitude, LOUVRE.latitude] });
    expect(await metresOnceHeightened(map, LOUVRE)).toBeLessThan(1);
  });

  it('stays where the visitor moved it during the flight', async () => {
    const { map } = flying();
    map.jumpTo({ center: [LOUVRE.longitude, LOUVRE.latitude] });
    expect(await metresOnceHeightened(map, LOUVRE)).toBeLessThan(1);
  });

  it('stays on the last position of the visitor', async () => {
    const { map, status$ } = flying();
    status$.next({ kind: 'following', move: 'jump', turn: 'kept', view: { center: LOUVRE } });
    expect(await metresOnceHeightened(map, LOUVRE)).toBeLessThan(1);
  });
});
