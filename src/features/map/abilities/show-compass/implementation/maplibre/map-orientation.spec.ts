import { firstValueFrom, take, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { mapLibreOrientation } from './map-orientation';

type OrientedMap = Parameters<ReturnType<typeof mapLibreOrientation>['watch']>[0];

type FakeMap = OrientedMap & {
  readonly turn: (type: 'rotate' | 'pitch' | 'moveend', value: number) => void;
  readonly asked: readonly unknown[];
};

const fakeMap = (moving = false): FakeMap => {
  const listeners = new Map<string, (event: unknown) => void>();
  const values = new Map<string, number>();
  const asked: unknown[] = [];
  return {
    asked,
    on: (type, listener) => listeners.set(type, listener),
    off: (type) => listeners.delete(type),
    getBearing: () => values.get('rotate') ?? 0,
    getPitch: () => values.get('pitch') ?? 0,
    isMoving: () => moving,
    easeTo: (camera): void => {
      asked.push(camera);
    },
    getCanvas: () => ({
      focus: (options): void => {
        asked.push(options);
      }
    }),
    turn: (type, value): void => {
      values.set(type, value);
      listeners.get(type)?.(undefined);
    }
  };
};

describe('orientation of the map of MapLibre', () => {
  it('is told at the start, then as the map turns and tilts', async () => {
    const map = fakeMap();
    const orientation = mapLibreOrientation();
    orientation.watch(map);
    const told = firstValueFrom(orientation.orientations().pipe(take(3), toArray()));
    map.turn('rotate', 30);
    map.turn('pitch', 40);

    expect(await told).toEqual([
      { bearing: 0, pitch: 0 },
      { bearing: 30, pitch: 0 },
      { bearing: 30, pitch: 40 }
    ]);
  });

  it('is put straight at once, and the keyboard goes back to the map', () => {
    const map = fakeMap();
    const orientation = mapLibreOrientation();
    orientation.watch(map);
    orientation.putNorthUp();

    expect(map.asked).toEqual([{ preventScroll: true }, { bearing: 0, pitch: 0 }]);
  });

  it('is put straight once, after the move under way', () => {
    const map = fakeMap(true);
    const orientation = mapLibreOrientation();
    orientation.watch(map);
    orientation.putNorthUp();
    const before = map.asked.length;
    map.turn('moveend', 0);
    map.turn('moveend', 0);

    expect([before, map.asked.length]).toEqual([1, 2]);
  });

  it('is left alone before there is a map', () => {
    const map = fakeMap();
    const orientation = mapLibreOrientation();
    orientation.putNorthUp();
    orientation.watch(map);

    expect(map.asked).toEqual([]);
  });
});
