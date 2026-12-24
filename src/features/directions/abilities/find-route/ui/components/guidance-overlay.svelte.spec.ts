import { Map as MapLibreMap, type StyleSpecification, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { type Observable, Subject, type Subscription } from 'rxjs';
import { describe, expect, it, onTestFinished } from 'vitest';
import { commands, page } from 'vitest/browser';
import type { Follow } from './guidance.presenter';
import { guidanceOverlay } from './guidance-overlay';

const EMPTY_STYLE: StyleSpecification = { version: 8, sources: {}, layers: [] };

const START: Follow = { at: { longitude: 2.35, latitude: 48.85 }, heading: 90, zoom: 17.6 };

const LEFT: Follow = { at: { longitude: 2.351, latitude: 48.85 }, heading: 0, zoom: 17.6 };

const mapOnScreen = (): MapLibreMap => {
  setWorkerUrl(workerUrl);
  const container = document.createElement('div');
  container.style.cssText = 'position: fixed; inset: 0';
  document.body.append(container);
  const map = new MapLibreMap({ container, style: EMPTY_STYLE, center: [2.3522, 48.8566], zoom: 13 });
  onTestFinished(() => {
    map.remove();
    container.remove();
  });
  return map;
};

const drawn = (overlay$: Observable<unknown>): Subscription => {
  const subscription = overlay$.subscribe();
  onTestFinished(() => subscription.unsubscribe());
  return subscription;
};

type Guided = {
  readonly map: MapLibreMap;
  readonly follows: Subject<Follow>;
  readonly recentres: Subject<void>;
  readonly drifts: boolean[];
  readonly subscription: Subscription;
};

const guided = (): Guided => {
  const map = mapOnScreen();
  const follows = new Subject<Follow>();
  const recentres = new Subject<void>();
  const drifts: boolean[] = [];
  const subscription = drawn(
    guidanceOverlay({
      follows,
      recentres,
      onDrift: (drifted): void => {
        drifts.push(drifted);
      }
    })(map)
  );
  follows.next(START);
  return { map, follows, recentres, drifts, subscription };
};

const settled = (map: MapLibreMap, read: () => unknown): unknown => (map.isMoving() ? undefined : read());

const touched = (map: MapLibreMap): void => {
  map.panBy([40, 0], { duration: 0 }, { originalEvent: new WheelEvent('wheel') });
};

const TRANSLATION = /translate\((?<x>-?[\d.]+)px, (?<y>-?[\d.]+)px\)/u;

const arrowAt = (map: MapLibreMap): string => {
  const { x, y } = map.project([LEFT.at.longitude, LEFT.at.latitude]);
  const moved = TRANSLATION.exec(map.getContainer().querySelector<HTMLElement>('.guidance-arrow')?.style.transform ?? '');
  return `${Math.round(Number(moved?.groups?.['x']) - x)}, ${Math.round(Number(moved?.groups?.['y']) - y)}`;
};

describe('the map during the guidance', () => {
  it('shows the simulated position of the visitor as an arrow', async () => {
    guided();

    await expect.element(page.getByRole('img', { name: 'Simulated position on the route' })).toBeVisible();
  });

  it('tilts the map', async () => {
    const { map } = guided();

    await expect.poll(() => settled(map, () => Math.round(map.getPitch())), { timeout: 5000 }).toBe(50);
  });

  it('turns the map the way of the step under way', async () => {
    const { map } = guided();

    await expect.poll(() => settled(map, () => Math.round(map.getBearing())), { timeout: 5000 }).toBe(90);
  });

  it('keeps the arrow below the middle of the map', async () => {
    const { map } = guided();

    await expect
      .poll(() => settled(map, () => map.project([START.at.longitude, START.at.latitude]).y > innerHeight * 0.55), {
        timeout: 5000
      })
      .toBe(true);
  });
});

describe('the next step of the guidance', () => {
  it('glides the arrow to it', async () => {
    const { map, follows } = guided();

    follows.next(LEFT);

    await expect.poll(() => settled(map, () => arrowAt(map)), { timeout: 5000 }).toBe('0, 0');
  });
});

describe('the map moved by the visitor during the guidance', () => {
  it('offers to re-centre once moved by hand', () => {
    const { map, drifts } = guided();

    touched(map);

    expect(drifts.at(-1)).toBe(true);
  });

  it('does not take its own moves for the visitor moving the map', async () => {
    const { map, drifts } = guided();

    await expect.poll(() => settled(map, () => drifts.includes(true)), { timeout: 5000 }).toBe(false);
  });

  it('brings the map back on the arrow when asked', async () => {
    const { map, recentres } = guided();
    map.jumpTo({ bearing: 200 });

    recentres.next();

    await expect.poll(() => settled(map, () => Math.round(map.getBearing())), { timeout: 5000 }).toBe(90);
  });

  it('tells the map is back on the arrow once asked', async () => {
    const { map, recentres, drifts } = guided();
    touched(map);

    recentres.next();

    await expect.poll(() => drifts.at(-1)).toBe(false);
  });
});

describe('the guidance for a visitor who asks for less motion', () => {
  it('moves at once for less motion', async () => {
    await commands.reduceMotion(true);
    onTestFinished(() => commands.reduceMotion(false));
    const { map, follows } = guided();

    follows.next(LEFT);

    expect(arrowAt(map)).toBe('0, 0');
  });

  it('recentres at once when the visitor asks for less motion', async () => {
    await commands.reduceMotion(true);
    onTestFinished(() => commands.reduceMotion(false));
    const { map, recentres } = guided();
    map.jumpTo({ bearing: 200 });

    recentres.next();

    await expect.poll(() => Math.round(map.getBearing())).toBe(90);
  });
});

describe('the end of the guidance', () => {
  it('lays the map flat, north up, when the guidance ends', () => {
    const { map, subscription } = guided();

    subscription.unsubscribe();

    expect([map.getPitch(), map.getBearing()]).toEqual([0, 0]);
  });

  it('takes the arrow away when the guidance ends', () => {
    const { map, subscription } = guided();

    subscription.unsubscribe();

    expect(map.getContainer().querySelector('.guidance-arrow')).toBeNull();
  });

  it('no longer offers to re-centre once the guidance ends', () => {
    const { map, subscription, drifts } = guided();
    subscription.unsubscribe();

    touched(map);

    expect(drifts.at(-1)).toBe(false);
  });
});
