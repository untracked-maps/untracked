import { BehaviorSubject, defer, EMPTY, lastValueFrom, of, take, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type CameraMove, type FramingInputs, frameMap } from './frame-map';
import type { MapMeasures } from './map-measures';

const LOUVRE = { longitude: 2.337_64, latitude: 48.860_61 };

const UPRIGHT: MapMeasures = { width: 400, height: 800, zoom: 13, topBarBottom: 72, sheet: { layout: 'bottom', height: 368 } };

const SIDEWAYS: MapMeasures = { ...UPRIGHT, width: 800, height: 400, sheet: { layout: 'side', width: 300, end: 312 } };

const NOTHING: FramingInputs = { placesOpened: EMPTY, districtsOpened: EMPTY, placesListed: EMPTY };

const movesWithTurn = (inputs: Partial<FramingInputs>): Promise<readonly CameraMove[]> => {
  const screen = new BehaviorSubject(UPRIGHT);
  const turns = defer(() => {
    screen.next(SIDEWAYS);
    return of('turned');
  });
  return lastValueFrom(
    frameMap({ measure: () => screen.pipe(take(1)), turns: () => turns })({ ...NOTHING, ...inputs }).pipe(toArray())
  );
};

describe('the map once the screen turns', () => {
  it('sets the place in the middle of what the turned screen leaves visible', async () => {
    expect(await movesWithTurn({ placesOpened: of(LOUVRE) })).toMatchObject([
      { offset: { right: 0, down: -148 } },
      { offset: { right: 156, down: 36 } }
    ]);
  });

  it('fits a route again beside the side panel', async () => {
    expect(await movesWithTurn({ routesShown: of([LOUVRE]) })).toMatchObject([
      { padding: { left: 36 } },
      { padding: { left: 360 } }
    ]);
  });
});

describe('the map under a spot the visitor touched', () => {
  it('stays until the screen turns, then flies to the spot without zooming', async () => {
    expect(await movesWithTurn({ spotsTouched: of(LOUVRE) })).toEqual([
      {
        kind: 'flight',
        center: LOUVRE,
        zoom: 13,
        offset: { right: 156, down: 36 },
        duration: 800,
        essential: false
      }
    ]);
  });

  it('stays while the screen does not turn', async () => {
    const moves = frameMap({ measure: () => of(UPRIGHT) })({ ...NOTHING, spotsTouched: of(LOUVRE) });

    expect(await lastValueFrom(moves.pipe(toArray()))).toEqual([]);
  });
});
