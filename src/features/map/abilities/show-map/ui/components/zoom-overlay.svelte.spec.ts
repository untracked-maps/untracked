import type { StyleSpecification } from 'maplibre-gl';
import { firstValueFrom, last, of, ReplaySubject, Subject, take } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { MapMove } from '../../domain/visitor-stops';
import MapCanvas from '../slots/map-canvas.slot.svelte';
import { type ZoomStep, zoomOverlay } from './zoom-overlay';

const EMPTY_STYLE: StyleSpecification = { version: 8, sources: {}, layers: [] };

const AT_ZOOM_13 = of({ basemap: EMPTY_STYLE, view: { center: { longitude: 2.35, latitude: 48.85 }, zoom: 13 } });

const moveOnceStepped = async (step: ZoomStep): Promise<MapMove> => {
  const steps = new ReplaySubject<ZoomStep>(1);
  const views = new Subject<MapMove>();
  views.pipe(take(1)).subscribe(() => steps.next(step));
  const stepped = firstValueFrom(views.pipe(take(2), last()));
  await render(MapCanvas, {
    scene: AT_ZOOM_13,
    label: 'Map',
    overlays: [zoomOverlay(steps)],
    onViewChange: (view: MapMove): void => views.next(view)
  });
  return stepped;
};

describe('zoom overlay', () => {
  it('zooms the map in by one level', async () => {
    expect((await moveOnceStepped('in')).zoom).toBe(14);
  });

  it('zooms the map out by one level', async () => {
    expect((await moveOnceStepped('out')).zoom).toBe(12);
  });

  it('zooms as the visitor', async () => {
    expect((await moveOnceStepped('in')).byVisitor).toBe(true);
  });
});
