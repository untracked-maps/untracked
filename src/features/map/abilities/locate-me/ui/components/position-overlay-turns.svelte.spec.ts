import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { filter, firstValueFrom, fromEvent, NEVER, Subject } from 'rxjs';
import { describe, expect, it, onTestFinished } from 'vitest';
import type { LocateMeStatus } from '../../domain/locate-me';
import { positionOverlay } from './position-overlay';

const NOTRE_DAME = { longitude: 2.3499, latitude: 48.853 };

const FOLLOWED = { kind: 'located', move: 'glide' } as const;

const KEPT: LocateMeStatus = { ...FOLLOWED, turn: 'kept', view: { center: NOTRE_DAME } };

const EAST_UP: LocateMeStatus = { ...FOLLOWED, turn: 'heading', view: { center: NOTRE_DAME, bearing: 90 } };

const NORTH_UP: LocateMeStatus = { ...FOLLOWED, turn: 'north', view: { center: NOTRE_DAME, bearing: 0 } };

type Followed = { readonly map: MapLibreMap; readonly statuses: Subject<LocateMeStatus> };

const mapThatFollows = (first: LocateMeStatus): Followed => {
  setWorkerUrl(workerUrl);
  const container = Object.assign(document.createElement('div'), { style: 'inline-size: 300px; block-size: 200px' });
  document.body.append(container);
  const center: [number, number] = [NOTRE_DAME.longitude, NOTRE_DAME.latitude];
  const map = new MapLibreMap({ container, style: { version: 8, sources: {}, layers: [] }, center, zoom: 13 });
  const statuses = new Subject<LocateMeStatus>();
  const shown = positionOverlay(statuses, NEVER)(map).subscribe();
  onTestFinished(() => {
    shown.unsubscribe();
    map.remove();
    container.remove();
  });
  statuses.next(first);
  return { map, statuses };
};

describe('position overlay, as the map is put straight', () => {
  it.each<[string, LocateMeStatus]>([
    ['as it was', KEPT],
    ['with north up', NORTH_UP]
  ])('lets the compass finish while it follows the visitor %s', async (_, status) => {
    const { map, statuses } = mapThatFollows(status);
    map.jumpTo({ bearing: 30, pitch: 40 }).easeTo({ bearing: 0, pitch: 0, duration: 200 });
    const settled = firstValueFrom(fromEvent(map, 'moveend'));
    statuses.next(status);
    await settled;

    expect([map.getBearing(), map.getPitch()]).toEqual([0, 0]);
  });

  it('puts north back up while the map still turns to the heading of the visitor', async () => {
    const { map, statuses } = mapThatFollows(EAST_UP);
    await firstValueFrom(fromEvent(map, 'rotate').pipe(filter(() => map.getBearing() > 1)));
    statuses.next(NORTH_UP);
    await firstValueFrom(fromEvent(map, 'moveend'));

    expect(map.getBearing()).toBe(0);
  });
});

describe('position overlay, as the visitor has just moved the map', () => {
  it('says that its flight takes over from their gesture', async () => {
    const { map, statuses } = mapThatFollows(KEPT);
    const started = firstValueFrom(fromEvent(map, 'movestart'));
    statuses.next({ kind: 'located', move: 'flight', turn: 'kept', view: { center: { longitude: 2.36, latitude: 48.86 } } });

    expect(await started).toMatchObject({ takesOver: true });
  });
});
