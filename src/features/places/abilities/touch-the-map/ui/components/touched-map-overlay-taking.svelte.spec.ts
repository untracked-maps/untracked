import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { BehaviorSubject, fromEvent, of } from 'rxjs';
import { describe, expect, it, onTestFinished } from 'vitest';
import { userEvent } from 'vitest/browser';
import { touchedMapOverlay } from './touched-map-overlay';

type Taking = Partial<Parameters<typeof touchedMapOverlay>[0]> & { readonly unheard?: boolean };

const CENTRE = { longitude: 2.352, latitude: 48.857 };

const FLORE = { id: 'flore', name: 'Café de Flore', at: { longitude: 2.3325, latitude: 48.8541 } };

const AT_THE_CENTRE = { longitude: expect.closeTo(CENTRE.longitude, 3), latitude: expect.closeTo(CENTRE.latitude, 3) };

const mapOnScreen = (): MapLibreMap => {
  setWorkerUrl(workerUrl);
  const container = document.body.appendChild(document.createElement('div'));
  container.style.cssText = 'position: fixed; inset: 0 auto auto 0; inline-size: 400px; block-size: 300px';
  const map = new MapLibreMap({
    container,
    style: { version: 8, sources: {}, layers: [] },
    center: [CENTRE.longitude, CENTRE.latitude],
    zoom: 13
  });
  onTestFinished(() => {
    map.remove();
    container.remove();
  });
  return map;
};

const touchedWith = async (taking: Taking, map: MapLibreMap = mapOnScreen()): Promise<readonly unknown[]> => {
  const done: unknown[] = [];
  const told = (item: unknown): void => {
    done.push(item);
  };
  const subscription = touchedMapOverlay({
    placeAt: () => undefined,
    vibrate: () => undefined,
    sheetOpen: of(false),
    picking: of(true),
    onOpenPlace: (id) => told(`opened ${id}`),
    onInspect: (spot) => told({ inspected: spot }),
    onClose: () => told('closed'),
    ...(taking.unheard === true ? {} : { onTakeSpot: (spot): void => told({ taken: spot }), onTakePlace: told }),
    ...taking
  })(map).subscribe();
  onTestFinished(() => subscription.unsubscribe());
  await userEvent.click(map.getCanvas());
  await new Promise((resolve) => {
    setTimeout(resolve, 400);
  });
  return done;
};

describe('touching the map while the visitor chooses a point of a trip', () => {
  it('takes the spot touched', async () => {
    expect(await touchedWith({})).toEqual([{ taken: AT_THE_CENTRE }]);
  });

  it('takes the place touched, with its name and where it is', async () => {
    expect(await touchedWith({ placeAt: () => FLORE })).toEqual([{ name: 'Café de Flore', at: FLORE.at }]);
  });

  it('takes the spot even when the choice ends once the finger is down', async () => {
    const map = mapOnScreen();
    const picking = new BehaviorSubject(true);
    const ended = fromEvent(map.getCanvasContainer(), 'mousedown').subscribe(() => picking.next(false));
    onTestFinished(() => ended.unsubscribe());
    expect(await touchedWith({ picking }, map)).toEqual([{ taken: AT_THE_CENTRE }]);
  });

  it('opens the sheet of the spot when no point is chosen', async () => {
    expect(await touchedWith({ picking: of(false) })).toEqual([{ inspected: AT_THE_CENTRE }]);
  });

  it('does nothing else when nothing takes the spot', async () => {
    expect(await touchedWith({ unheard: true })).toEqual([]);
  });
});

describe('touching the map while the visitor follows directions', () => {
  it('opens nothing', async () => {
    expect(await touchedWith({ picking: of(false), directing: of(true), placeAt: () => FLORE })).toEqual([]);
  });

  it('still takes the spot while the visitor chooses a point of the trip', async () => {
    expect(await touchedWith({ directing: of(true) })).toEqual([{ taken: AT_THE_CENTRE }]);
  });
});

describe('touching a bike station on the map', () => {
  const Rivoli: Taking = { bikeStationAt: () => 'rivoli', placeAt: () => FLORE };

  it('tells of the station and takes nothing', async () => {
    const told: string[] = [];
    const done = await touchedWith({
      ...Rivoli,
      onBikeStation: (id) => {
        told.push(id);
      }
    });
    expect([told, done]).toEqual([['rivoli'], []]);
  });

  it('does nothing else when nothing hears it', async () => {
    expect(await touchedWith({ ...Rivoli, picking: of(false) })).toEqual([]);
  });
});
