import { EMPTY, firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type CameraMove, frameMap } from './frame-map';
import type { MapMeasures } from './map-measures';

const LOUVRE = { longitude: 2.337_64, latitude: 48.860_61 };

const PHONE: MapMeasures = { width: 400, height: 800, zoom: 13, topBarBottom: 72, sheet: { layout: 'bottom', height: 368 } };

const moveOnTouch = (measures: MapMeasures): Promise<CameraMove> =>
  firstValueFrom(
    frameMap({ measure: () => of(measures) })({
      placesOpened: EMPTY,
      districtsOpened: EMPTY,
      placesListed: EMPTY,
      exitsTouched: of(LOUVRE)
    })
  );

describe('the flight to an exit', () => {
  it('shows the exit at zoom 17 from afar', async () => {
    expect(await moveOnTouch(PHONE)).toMatchObject({ kind: 'flight', center: LOUVRE, zoom: 17 });
  });

  it('keeps a closer zoom', async () => {
    expect(await moveOnTouch({ ...PHONE, zoom: 18 })).toMatchObject({ zoom: 18 });
  });

  it('flies in 800 ms', async () => {
    expect(await moveOnTouch(PHONE)).toMatchObject({ duration: 800 });
  });

  it('sets the exit in the middle of what the top bar and a bottom sheet leave visible', async () => {
    expect(await moveOnTouch(PHONE)).toMatchObject({ offset: { right: 0, down: -148 } });
  });
});
