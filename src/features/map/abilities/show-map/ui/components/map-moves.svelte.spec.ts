import type { Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import { filter, firstValueFrom, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { MapMove } from '../../domain/visitor-stops';
import MapCanvas from '../slots/map-canvas.slot.svelte';

const LAND: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'land', type: 'background', paint: { 'background-color': '#f4efe1' } }]
};

const ON_THE_SEINE = of({ basemap: LAND, view: { center: { longitude: 2.35, latitude: 48.85 }, zoom: 15 } });

type Moved = (map: MapLibreMap) => void;

const HALFWAY_THERE = 2.5;

const ELSEWHERE: [number, number] = [3, 48.85];

const movesAfter = async (move: Moved): Promise<MapMove> => {
  const moves = new Subject<MapMove>();
  const second = firstValueFrom(moves.pipe(filter(({ center }) => center.longitude > HALFWAY_THERE)));
  const onMap = (map: MapLibreMap): void => {
    map.once('moveend', () => move(map));
  };
  await render(MapCanvas, { scene: ON_THE_SEINE, label: 'Map', onMap, onViewChange: (told: MapMove) => moves.next(told) });
  return second;
};

describe('map canvas moves, by whom', () => {
  it('tells a move the visitor made by hand', async () => {
    const move = await movesAfter((map) => map.jumpTo({ center: ELSEWHERE }, { originalEvent: new MouseEvent('mouseup') }));

    expect(move.byVisitor).toBe(true);
  });

  it('tells a move the app made apart from the visitor', async () => {
    const move = await movesAfter((map) => map.jumpTo({ center: ELSEWHERE }));

    expect(move.byVisitor).toBe(false);
  });

  it('tells the bounds the map shows around its centre once it has moved', async () => {
    const { bounds, center } = await movesAfter((map) => map.jumpTo({ center: ELSEWHERE }));

    expect([
      bounds.west < center.longitude,
      bounds.south < center.latitude,
      bounds.east > center.longitude,
      bounds.north > center.latitude
    ]).toEqual([true, true, true, true]);
  });
});
