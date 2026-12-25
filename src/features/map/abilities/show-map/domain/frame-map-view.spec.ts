import { EMPTY, firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type CameraMove, type FramedView, frameMap } from './frame-map';
import type { MapMeasures } from './map-measures';

const LOUVRE = { longitude: 2.337_64, latitude: 48.860_61 };

const LARGE: MapMeasures = {
  width: 1280,
  height: 800,
  zoom: 13,
  topBarBottom: 72,
  sheet: { layout: 'side', width: 400, end: 412 }
};

const moveOf = (view: FramedView): Promise<CameraMove> =>
  firstValueFrom(
    frameMap({ measure: () => of(LARGE) })({
      placesOpened: EMPTY,
      districtsOpened: EMPTY,
      placesListed: EMPTY,
      viewsOpened: of(view)
    })
  );

describe('the flight to a view', () => {
  it('flies to the centre of the view', async () => {
    expect(await moveOf({ at: LOUVRE, zoom: 15 })).toMatchObject({ kind: 'flight', center: LOUVRE });
  });

  it('shows the zoom of the view, even farther than the map', async () => {
    expect(await moveOf({ at: LOUVRE, zoom: 11 })).toMatchObject({ zoom: 11 });
  });

  it('keeps the centre of the view in the middle of the map, whatever covers it', async () => {
    expect(await moveOf({ at: LOUVRE, zoom: 15 })).toMatchObject({ offset: { right: 0, down: 0 } });
  });

  it('flies in 800 ms', async () => {
    expect(await moveOf({ at: LOUVRE, zoom: 15 })).toMatchObject({ duration: 800 });
  });
});
