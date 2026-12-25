import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { EMPTY, lastValueFrom, of, timer } from 'rxjs';
import { describe, expect, it, onTestFinished } from 'vitest';
import { page } from 'vitest/browser';
import type { FramingInputs } from '../../domain/frame-map';
import type { Coordinates } from '../../domain/show-map';
import { framingOverlay } from './framing-overlay';

const LOUVRE: Coordinates = { longitude: 2.337_64, latitude: 48.860_61 };

const ORSAY: Coordinates = { longitude: 2.326_56, latitude: 48.86 };

const NOTHING_FRAMED: FramingInputs = { placesOpened: EMPTY, districtsOpened: EMPTY, placesListed: EMPTY };

const OPENED: FramingInputs = { ...NOTHING_FRAMED, placesOpened: of(LOUVRE) };

const TOUCHED: FramingInputs = { ...NOTHING_FRAMED, spotsTouched: of(LOUVRE) };

const WELL_AFTER_THE_TURN = 600;

const placed = (attribute: string, style: string): HTMLElement => {
  const element = Object.assign(document.createElement('div'), { style: `position: fixed; ${style}` });
  element.setAttribute(attribute, '');
  document.body.append(element);
  onTestFinished(() => element.remove());
  return element;
};

const uprightMap = async (inputs: FramingInputs): Promise<MapLibreMap> => {
  await page.viewport(390, 844);
  placed('data-sheet-top', 'inset-block-start: 0; block-size: 72px');
  placed('data-sheet-open', '--sheet-height: 388px; inset-inline-start: 12px; inline-size: 400px');
  setWorkerUrl(workerUrl);
  const map = new MapLibreMap({
    container: placed('data-map', 'inset: 0'),
    style: { version: 8, sources: {}, layers: [] },
    center: [2.3522, 48.8566],
    zoom: 13
  });
  const framing = framingOverlay(inputs)(map).subscribe();
  onTestFinished(() => {
    framing.unsubscribe();
    map.remove();
  });
  return map;
};

const pixelOf = (map: MapLibreMap, { longitude, latitude }: Coordinates): string => {
  const { x, y } = map.project([longitude, latitude]);
  return `${Math.round(x)}, ${Math.round(y)}`;
};

const landedAt = (map: MapLibreMap): ReturnType<typeof expect.poll<unknown>> =>
  expect.poll(() => (map.isMoving() ? undefined : pixelOf(map, LOUVRE)), { timeout: 5000 });

const placeOpened = async (): Promise<MapLibreMap> => {
  const map = await uprightMap(OPENED);
  await landedAt(map).toBe('195, 264');
  return map;
};

describe('the map once the screen turns', () => {
  it('flies back to the place in what the turned screen leaves visible', async () => {
    const map = await placeOpened();

    await page.viewport(844, 390);

    await landedAt(map).toBe('628, 231');
  });

  it('sets the place right too when the screen turns on the way', async () => {
    const map = await uprightMap(OPENED);
    await expect.poll(() => map.isMoving()).toBe(true);

    await page.viewport(844, 390);

    await landedAt(map).toBe('628, 231');
  });

  it('keeps the view of the visitor who moved the map', async () => {
    const map = await placeOpened();
    map.jumpTo({ center: [ORSAY.longitude, ORSAY.latitude] });

    await page.viewport(844, 390);
    await lastValueFrom(timer(WELL_AFTER_THE_TURN));

    expect(pixelOf(map, ORSAY)).toBe('422, 195');
  });

  it('stays when only the height of the screen changes, as under a keyboard', async () => {
    const map = await placeOpened();
    const before = map.getCenter().toString();

    await page.viewport(390, 300);
    await lastValueFrom(timer(WELL_AFTER_THE_TURN));

    expect(map.getCenter().toString()).toBe(before);
  });

  it('flies to the spot the visitor touched', async () => {
    const map = await uprightMap(TOUCHED);

    await page.viewport(844, 390);

    await landedAt(map).toBe('628, 231');
  });
});
