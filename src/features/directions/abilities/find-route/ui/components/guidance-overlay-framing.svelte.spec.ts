import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { NEVER, Subject, type Subscription } from 'rxjs';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import type { Follow } from './guidance.presenter';
import { guidanceOverlay } from './guidance-overlay';

const START: Follow = { at: { longitude: 2.35, latitude: 48.85 }, heading: 90, zoom: 17.6 };

const placed = (style: string, name: `data-${string}` = 'data-map'): HTMLElement => {
  const box = Object.assign(document.createElement('div'), { style: `position: fixed; ${style}` });
  box.toggleAttribute(name);
  document.body.append(box);
  onTestFinished(() => box.remove());
  return box;
};

type Followed = { readonly map: MapLibreMap; readonly panel: HTMLElement; readonly guidance: Subscription };

const followed = async (): Promise<Followed> => {
  setWorkerUrl(workerUrl);
  const panel = placed('inset: 0 0 auto; block-size: 200px', 'data-sheet-top');
  const map = new MapLibreMap({ container: placed('inset: 0'), style: { version: 8, sources: {}, layers: [] } });
  const follows = new Subject<Follow>();
  const guidance = guidanceOverlay({ follows, recentres: NEVER, onDrift: (): void => undefined })(map).subscribe();
  onTestFinished(() => {
    guidance.unsubscribe();
    map.remove();
  });
  follows.next(START);
  await vi.waitUntil(() => map.getPadding().top !== 0);
  return { map, panel, guidance };
};

describe('the framing of the guidance', () => {
  it('gives the whole map back to what is framed after it', async () => {
    const { map, guidance } = await followed();

    guidance.unsubscribe();

    expect(map.getPadding()).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
  });
});
