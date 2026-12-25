import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { animationFrames, lastValueFrom, NEVER, Subject, type Subscription, take } from 'rxjs';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { Follow } from './guidance.presenter';
import { guidanceOverlay } from './guidance-overlay';

const START: Follow = { at: { longitude: 2.35, latitude: 48.85 }, heading: 90, zoom: 17.6 };

const FAR: Follow = { ...START, at: { longitude: 2.37, latitude: 48.85 } };

const LONGEST_GLIDE = 2000;

const placed = (style: string, name: `data-${string}` = 'data-map'): HTMLElement => {
  const box = Object.assign(document.createElement('div'), { style: `position: fixed; ${style}` });
  box.toggleAttribute(name);
  document.body.append(box);
  onTestFinished(() => box.remove());
  return box;
};

type Followed = {
  readonly map: MapLibreMap;
  readonly panel: HTMLElement;
  readonly follows: Subject<Follow>;
  readonly guidance: Subscription;
  readonly drifts: readonly boolean[];
};

const mapShown = (): MapLibreMap => {
  setWorkerUrl(workerUrl);
  return new MapLibreMap({ container: placed('inset: 0'), style: { version: 8, sources: {}, layers: [] } });
};

const followed = async (): Promise<Followed> => {
  const panel = placed('inset: 0 0 auto; block-size: 200px', 'data-sheet-top');
  const map = mapShown();
  const follows = new Subject<Follow>();
  const drifts: boolean[] = [];
  const onDrift = (drifted: boolean): void => {
    drifts.push(drifted);
  };
  const guidance = guidanceOverlay({ follows, recentres: NEVER, onDrift })(map).subscribe();
  onTestFinished(() => {
    guidance.unsubscribe();
    map.remove();
  });
  follows.next(START);
  await vi.waitUntil(() => map.getPadding().top !== 0);
  return { map, panel, follows, guidance, drifts };
};

const framesDrawn = (): Promise<unknown> => lastValueFrom(animationFrames().pipe(take(10)));

const glideWhilePanelGrows = async ({ map, panel, follows }: Followed): Promise<number> => {
  const start = performance.now();
  follows.next(FAR);
  await framesDrawn();
  panel.style.blockSize = '300px';
  await framesDrawn();
  await vi.waitUntil(() => !map.isMoving(), { timeout: 8000 });
  return performance.now() - start;
};

beforeEach(() => page.viewport(390, 844));

describe('the framing of the guidance', () => {
  it('follows the panel once it grows', async () => {
    const { map, panel } = await followed();

    panel.style.blockSize = '300px';

    await expect.poll(() => map.getPadding().top).toBe(300);
  });

  it('keeps the arrow above the credit that lies over the bar', async () => {
    placed('inset: auto 0 0; block-size: 100px; --sheet-height: 100px', 'data-sheet-open');
    placed('inset: auto 0 100px; block-size: 56px', 'data-sheet-above');

    const { map } = await followed();

    expect(map.getPadding().bottom).toBe(156);
  });

  it('keeps the arrow above the credit that lies beside the side panel', async () => {
    await page.viewport(667, 331);
    placed('inset: auto 0 12px; block-size: 56px', 'data-sheet-above');

    const { map } = await followed();

    expect(map.getPadding().bottom).toBe(68);
  });

  it('keeps room for the arrow beside a panel as low as the credit on a low screen', async () => {
    await page.viewport(568, 320);
    placed('inset: auto 0 12px; block-size: 92px', 'data-sheet-above');

    const { map } = await followed();

    expect(map.getPadding().top).toBe(96);
  });

  it('gives the arrow the whole height beside the side panel once the credit is folded', async () => {
    await page.viewport(667, 331);
    placed('display: none', 'data-sheet-above');

    const { map } = await followed();

    expect(map.getPadding().bottom).toBe(0);
  });

  it('keeps the view of the visitor who moved the map once the panel grows', async () => {
    const { map, panel } = await followed();
    map.fire('dragstart', { originalEvent: new MouseEvent('mousedown') });

    panel.style.blockSize = '300px';
    await framesDrawn();

    expect(map.getPadding().top).toBe(200);
  });

  it('keeps the pace of the arrow once the panel grows on the way', async () => {
    expect(await glideWhilePanelGrows(await followed())).toBeGreaterThan(LONGEST_GLIDE * 0.9);
  });

  it('gives the whole map back to what is framed after it', async () => {
    const { map, guidance } = await followed();

    guidance.unsubscribe();

    expect(map.getPadding()).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
  });
});

describe('the map moved without touching it', () => {
  it('offers to re-centre once zoomed with the wheel', async () => {
    const { map, drifts } = await followed();

    map.getCanvas().dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -120 }));

    await expect.poll(() => drifts.at(-1)).toBe(true);
  });

  it('offers to re-centre once moved with the arrow keys', async () => {
    const { map, drifts } = await followed();
    map.getCanvas().focus();

    await userEvent.keyboard('{ArrowLeft}');

    await expect.poll(() => drifts.at(-1)).toBe(true);
  });
});
