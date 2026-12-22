import { LngLat, Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { BehaviorSubject, NEVER, type Observable, of, Subject, type Subscription } from 'rxjs';
import { describe, expect, it, onTestFinished } from 'vitest';
import { page } from 'vitest/browser';
import type { LocateMeStatus } from '../../domain/locate-me';
import { positionOverlay } from './position-overlay';

const NOTRE_DAME = { longitude: 2.3499, latitude: 48.853 };
const CENTRED_ON_NOTRE_DAME: LocateMeStatus = {
  kind: 'located',
  move: 'flight',
  turn: 'kept',
  view: { center: NOTRE_DAME, zoom: 16 }
};
const LOCATING: LocateMeStatus = { kind: 'locating' };
const OPENING_ON_NOTRE_DAME: LocateMeStatus = {
  kind: 'following',
  move: 'jump',
  turn: 'kept',
  view: { center: NOTRE_DAME, zoom: 15.5 }
};
const TURNED_TO_THE_EAST: LocateMeStatus = {
  kind: 'located',
  move: 'glide',
  turn: 'heading',
  view: { center: NOTRE_DAME, bearing: 90 }
};

const parisMap = (): MapLibreMap => {
  setWorkerUrl(workerUrl);
  const container = document.createElement('div');
  container.style.setProperty('inline-size', '400px');
  container.style.setProperty('block-size', '300px');
  document.body.append(container);
  const map = new MapLibreMap({
    container,
    style: { version: 8, sources: {}, layers: [] },
    center: [2.3522, 48.8566],
    zoom: 13
  });
  onTestFinished(() => {
    map.remove();
    container.remove();
  });
  return map;
};

const showing = (overlay$: Observable<unknown>): Subscription => {
  const subscription = overlay$.subscribe();
  onTestFinished(() => subscription.unsubscribe());
  return subscription;
};

const settledOf = (map: MapLibreMap): Promise<unknown> =>
  new Promise((resolve) => {
    map.once('moveend', resolve);
  });

const lastly = (status: LocateMeStatus): Observable<LocateMeStatus> => new BehaviorSubject(status);

describe('position overlay', () => {
  it('marks the position of the visitor on the map', async () => {
    showing(positionOverlay(lastly(CENTRED_ON_NOTRE_DAME), NEVER)(parisMap()));

    await expect.element(page.getByRole('img', { name: 'Your position' })).toBeVisible();
  });

  it('marks nothing while the position is on its way', async () => {
    showing(positionOverlay(lastly(LOCATING), NEVER)(parisMap()));

    await expect.element(page.getByRole('img', { name: 'Your position' })).not.toBeInTheDocument();
  });

  it('flies to the position of the visitor', async () => {
    const map = parisMap();

    showing(positionOverlay(lastly(CENTRED_ON_NOTRE_DAME), NEVER)(map));

    await expect
      .poll(() => map.getCenter().distanceTo(new LngLat(NOTRE_DAME.longitude, NOTRE_DAME.latitude)), { timeout: 5000 })
      .toBeLessThan(1);
  });

  it('zooms in to the level of the view', async () => {
    const map = parisMap();

    showing(positionOverlay(lastly(CENTRED_ON_NOTRE_DAME), NEVER)(map));

    await expect.poll(() => map.getZoom(), { timeout: 5000 }).toBe(16);
  });

  it('removes the mark once the map no longer shows it', async () => {
    const overlay = showing(positionOverlay(lastly(CENTRED_ON_NOTRE_DAME), NEVER)(parisMap()));

    overlay.unsubscribe();

    await expect.element(page.getByRole('img', { name: 'Your position' })).not.toBeInTheDocument();
  });

  it('stops following the position once the map no longer shows it', () => {
    const status$ = new Subject<LocateMeStatus>();
    const map = parisMap();
    const overlay = showing(positionOverlay(status$, NEVER)(map));

    overlay.unsubscribe();
    status$.next(CENTRED_ON_NOTRE_DAME);

    expect(map.isMoving()).toBe(false);
  });

  it('marks the position the map opens on', async () => {
    showing(positionOverlay(of(OPENING_ON_NOTRE_DAME), NEVER)(parisMap()));

    await expect.element(page.getByRole('img', { name: 'Your position' })).toBeVisible();
  });

  it('opens on the position of the visitor at once, without flying', () => {
    const map = parisMap();

    showing(positionOverlay(of(OPENING_ON_NOTRE_DAME), NEVER)(map));

    expect(map.getCenter().distanceTo(new LngLat(NOTRE_DAME.longitude, NOTRE_DAME.latitude))).toBeLessThan(1);
  });

  it('opens at the zoom level of the opening', () => {
    const map = parisMap();

    showing(positionOverlay(of(OPENING_ON_NOTRE_DAME), NEVER)(map));

    expect(map.getZoom()).toBe(15.5);
  });
});

describe('position overlay, as the visitor turns', () => {
  it('turns the map to the bearing of the view', async () => {
    const map = parisMap();

    showing(positionOverlay(lastly(TURNED_TO_THE_EAST), NEVER)(map));

    await expect.poll(() => map.getBearing(), { timeout: 5000 }).toBe(90);
  });

  it('keeps the bearing of the map when the view has none', async () => {
    const map = parisMap();
    map.setBearing(30);

    const settled = settledOf(map);
    showing(positionOverlay(lastly(CENTRED_ON_NOTRE_DAME), NEVER)(map));
    await settled;

    expect(map.getBearing()).toBe(30);
  });

  it('keeps the zoom level of the map when the view has none', async () => {
    const map = parisMap();

    const settled = settledOf(map);
    showing(positionOverlay(lastly(TURNED_TO_THE_EAST), NEVER)(map));
    await settled;

    expect(map.getZoom()).toBe(13);
  });

  it('lets a zoom end while it follows the visitor', async () => {
    const map = parisMap();

    const settled = settledOf(map.zoomTo(11, { duration: 200 }));
    showing(positionOverlay(lastly(TURNED_TO_THE_EAST), NEVER)(map));
    await settled;

    expect(map.getZoom()).toBe(11);
  });

  it('shows the heading of the visitor once it is known', async () => {
    const map = parisMap();

    showing(positionOverlay(lastly(CENTRED_ON_NOTRE_DAME), of(60))(map));

    await expect.poll(() => map.getContainer().querySelector('.locate-me-heading')?.hasAttribute('hidden')).toBe(false);
  });

  it('turns the mark of the visitor to their heading', async () => {
    const map = parisMap();

    showing(positionOverlay(lastly(CENTRED_ON_NOTRE_DAME), of(60))(map));

    await expect
      .poll(() => map.getContainer().querySelector<HTMLElement>('.locate-me-mark')?.style.transform)
      .toContain('60deg');
  });

  it('hides the heading of the visitor while it is unknown', async () => {
    const map = parisMap();

    showing(positionOverlay(lastly(CENTRED_ON_NOTRE_DAME), of(60, undefined))(map));

    await expect.poll(() => map.getContainer().querySelector('.locate-me-heading')?.hasAttribute('hidden')).toBe(true);
  });
});
