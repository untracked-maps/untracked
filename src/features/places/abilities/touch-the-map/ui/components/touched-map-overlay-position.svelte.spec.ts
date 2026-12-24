import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { of } from 'rxjs';
import { expect, it, onTestFinished } from 'vitest';
import { userEvent } from 'vitest/browser';
import { touchedMapOverlay } from './touched-map-overlay';

const FLORE = { id: 'flore', name: 'Café de Flore', at: { longitude: 2.3325, latitude: 48.8541 } };

type Ports = Pick<Parameters<typeof touchedMapOverlay>[0], 'placeAt' | 'claimedAt'>;

const shiftedMap = (): MapLibreMap => {
  setWorkerUrl(workerUrl);
  const shifted = document.createElement('div');
  shifted.style.cssText = 'position: fixed; left: 50px; top: 40px; width: 400px; height: 300px';
  document.body.append(shifted);
  const map = new MapLibreMap({ container: shifted, style: { version: 8, sources: {}, layers: [] } });
  onTestFinished(() => {
    map.remove();
    shifted.remove();
  });
  return map;
};

const openedOn = (map: MapLibreMap, ports: Ports): readonly string[] => {
  const opened: string[] = [];
  const subscription = touchedMapOverlay({
    ...ports,
    vibrate: () => undefined,
    sheetOpen: of(false),
    onOpenPlace: (id) => {
      opened.push(id);
    },
    onInspect: () => undefined,
    onClose: () => undefined
  })(map).subscribe();
  onTestFinished(() => subscription.unsubscribe());
  return opened;
};

const fingerDown = (map: MapLibreMap, clientX: number, isPrimary: boolean): void => {
  map.getCanvasContainer().dispatchEvent(new PointerEvent('pointerdown', { clientX, clientY: 190, bubbles: true, isPrimary }));
};

const pause = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

const held = (): Promise<void> => pause(600);

const waited = (): Promise<void> => pause(400);

const clicked = (map: MapLibreMap, clientX: number): void => {
  ['mousedown', 'mouseup', 'click'].map((type) =>
    map.getCanvasContainer().dispatchEvent(new MouseEvent(type, { clientX, clientY: 190, bubbles: true }))
  );
};

const tapped = (map: MapLibreMap, clientX: number): void => {
  fingerDown(map, clientX, true);
  clicked(map, clientX);
};

it('finds the place where the finger went down on a map away from the corner of the page', async () => {
  const map = shiftedMap();
  const opened = openedOn(map, { placeAt: (_, { x, y }) => (x === 200 && y === 150 ? FLORE : undefined) });

  fingerDown(map, 250, true);
  await held();

  expect(opened).toEqual(['flore']);
});

it('opens nothing when two fingers are down', async () => {
  const map = shiftedMap();
  const opened = openedOn(map, { placeAt: () => FLORE });

  fingerDown(map, 250, true);
  fingerDown(map, 350, false);
  await held();

  expect(opened).toEqual([]);
});

it('leaves a touch to what is drawn there when it claims it', async () => {
  const map = shiftedMap();
  const opened = openedOn(map, { placeAt: () => FLORE, claimedAt: (touched) => touched === map });

  await userEvent.click(map.getCanvas(), { position: { x: 200, y: 150 } });
  await waited();

  expect(opened).toEqual([]);
});

it('opens nothing on a double touch, which zooms the map', async () => {
  const map = shiftedMap();
  const opened = openedOn(map, { placeAt: () => FLORE });

  tapped(map, 250);
  tapped(map, 280);
  await waited();

  expect(opened).toEqual([]);
});

it('opens the place of the last of two touches far from each other', async () => {
  const map = shiftedMap();
  const opened = openedOn(map, { placeAt: (_, { x }) => ({ ...FLORE, id: `at ${x}` }) });

  tapped(map, 250);
  tapped(map, 281);
  await waited();

  expect(opened).toEqual(['at 231']);
});

it('opens the place of each of two touches a moment apart', async () => {
  const map = shiftedMap();
  const opened = openedOn(map, { placeAt: () => FLORE });

  tapped(map, 250);
  await waited();
  tapped(map, 250);
  await waited();

  expect(opened).toEqual(['flore', 'flore']);
});

it('counts a click that no press announced', async () => {
  const map = shiftedMap();
  const opened = openedOn(map, { placeAt: () => FLORE });

  clicked(map, 250);
  await waited();

  expect(opened).toEqual(['flore']);
});
