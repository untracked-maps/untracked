import { EMPTY, firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type CameraMove, frameMap } from './frame-map';
import type { MapMeasures } from './map-measures';

const PHONE: MapMeasures = { width: 400, height: 800, zoom: 13, topBarBottom: 100, sheet: { layout: 'bottom', height: 368 } };

const LARGE: MapMeasures = { ...PHONE, width: 1280, sheet: { layout: 'side', width: 400, end: 412 } };

const moveToRoute = (measures: MapMeasures): Promise<CameraMove> =>
  firstValueFrom(
    frameMap({ measure: () => of(measures) })({
      placesOpened: EMPTY,
      districtsOpened: EMPTY,
      placesListed: EMPTY,
      routesShown: of([
        { longitude: 2.337_64, latitude: 48.860_61 },
        { longitude: 2.326_56, latitude: 48.86 }
      ])
    })
  );

describe('the fit of a route', () => {
  it('fits the whole route', async () => {
    expect(await moveToRoute(PHONE)).toMatchObject({
      kind: 'fit',
      bounds: { west: 2.326_56, south: 48.86, east: 2.337_64, north: 48.860_61 }
    });
  });

  it('goes no closer than zoom 17, in 700 ms', async () => {
    expect(await moveToRoute(PHONE)).toMatchObject({ maxZoom: 17, duration: 700 });
  });

  it('keeps under the top bar the room of the bubble of the duration, on a phone', async () => {
    expect(await moveToRoute(PHONE)).toMatchObject({ padding: { top: 140, right: 36, bottom: 392, left: 36 } });
  });

  it('keeps the buttons of the map free, on a large screen', async () => {
    expect(await moveToRoute(LARGE)).toMatchObject({ padding: { top: 60, right: 100, bottom: 60, left: 460 } });
  });
});
