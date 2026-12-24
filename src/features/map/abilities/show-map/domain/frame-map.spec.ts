import { EMPTY, firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type CameraMove, type FramingInputs, frameMap } from './frame-map';
import type { MapMeasures } from './map-measures';
import type { Coordinates } from './show-map';

const LOUVRE = { longitude: 2.337_64, latitude: 48.860_61 };

const ORSAY = { longitude: 2.326_56, latitude: 48.86 };

const PHONE: MapMeasures = { width: 400, height: 800, zoom: 13, topBarBottom: 72, sheet: { layout: 'bottom', height: 368 } };

const LARGE: MapMeasures = {
  width: 1280,
  height: 800,
  zoom: 13,
  topBarBottom: 72,
  sheet: { layout: 'side', width: 400, end: 412 }
};

type Framed =
  | { readonly kind: 'place'; readonly at: Coordinates }
  | { readonly kind: 'district'; readonly at: Coordinates; readonly outline?: readonly Coordinates[] }
  | { readonly kind: 'places'; readonly at: readonly [Coordinates, ...Coordinates[]] }
  | { readonly kind: 'view'; readonly at: Coordinates; readonly zoom: number };

const inputsOf = (framed: Framed): FramingInputs => ({
  placesOpened: framed.kind === 'place' ? of(framed.at) : EMPTY,
  districtsOpened: framed.kind === 'district' ? of({ at: framed.at, outline: framed.outline ?? [] }) : EMPTY,
  placesListed: framed.kind === 'places' ? of(framed.at) : EMPTY,
  ...(framed.kind === 'view' ? { viewsOpened: of({ at: framed.at, zoom: framed.zoom }) } : {})
});

const moveOf = (framed: Framed, measures: MapMeasures): Promise<CameraMove> =>
  firstValueFrom(frameMap({ measure: () => of(measures) })(inputsOf(framed)));

describe('the flight to one place', () => {
  it('flies to the place', async () => {
    expect(await moveOf({ kind: 'place', at: LOUVRE }, PHONE)).toMatchObject({ kind: 'flight', center: LOUVRE });
  });

  it('flies in 800 ms', async () => {
    expect(await moveOf({ kind: 'place', at: LOUVRE }, PHONE)).toMatchObject({ duration: 800 });
  });

  it('zooms in to zoom 16.5 from afar', async () => {
    expect(await moveOf({ kind: 'place', at: LOUVRE }, PHONE)).toMatchObject({ zoom: 16.5 });
  });

  it('keeps a closer zoom', async () => {
    expect(await moveOf({ kind: 'place', at: LOUVRE }, { ...PHONE, zoom: 18 })).toMatchObject({ zoom: 18 });
  });

  it('sets the place in the middle of what the top bar and a bottom sheet leave visible', async () => {
    expect(await moveOf({ kind: 'place', at: LOUVRE }, PHONE)).toMatchObject({ offset: { right: 0, down: -148 } });
  });

  it('keeps free the room a bottom sheet takes once filled', async () => {
    expect(await moveOf({ kind: 'place', at: LOUVRE }, { ...PHONE, sheet: { layout: 'bottom', height: 110 } })).toMatchObject({
      offset: { down: -148 }
    });
  });

  it('sets the place above a bottom sheet taller than that', async () => {
    expect(await moveOf({ kind: 'place', at: LOUVRE }, { ...PHONE, sheet: { layout: 'bottom', height: 400 } })).toMatchObject({
      offset: { down: -164 }
    });
  });

  it('sets the place in the middle of what the top bar and a side panel leave visible', async () => {
    expect(await moveOf({ kind: 'place', at: LOUVRE }, LARGE)).toMatchObject({ offset: { right: 206, down: 36 } });
  });

  it('rounds the offset to whole pixels', async () => {
    expect(
      await moveOf({ kind: 'place', at: LOUVRE }, { ...PHONE, topBarBottom: 71, sheet: { layout: 'side', width: 1, end: 1 } })
    ).toMatchObject({ offset: { right: 1, down: 36 } });
  });

  it('can be left out of the animation', async () => {
    expect(await moveOf({ kind: 'place', at: LOUVRE }, PHONE)).toMatchObject({ essential: false });
  });
});

describe('the fit of several places', () => {
  const framed: Framed = { kind: 'places', at: [LOUVRE, ORSAY] };

  it('fits the places', async () => {
    expect(await moveOf(framed, PHONE)).toMatchObject({
      kind: 'fit',
      bounds: { west: 2.326_56, south: 48.86, east: 2.337_64, north: 48.860_61 }
    });
  });

  it('fits a single place on itself', async () => {
    expect(await moveOf({ kind: 'places', at: [ORSAY] }, PHONE)).toMatchObject({
      bounds: { west: 2.326_56, south: 48.86, east: 2.326_56, north: 48.86 }
    });
  });

  it('fits in 700 ms', async () => {
    expect(await moveOf(framed, PHONE)).toMatchObject({ duration: 700 });
  });

  it('goes no closer than zoom 17', async () => {
    expect(await moveOf(framed, PHONE)).toMatchObject({ maxZoom: 17 });
  });

  it('keeps 24 px under the top bar and above the sheet, 36 px on the sides, on a phone', async () => {
    expect(await moveOf(framed, PHONE)).toMatchObject({ padding: { top: 96, right: 36, bottom: 392, left: 36 } });
  });

  it('keeps the credits floating above the sheet free too, on a phone', async () => {
    expect(await moveOf(framed, { ...PHONE, aboveSheet: 56 })).toMatchObject({ padding: { bottom: 448 } });
  });

  it('counts the sheet for 60 % of the map at most', async () => {
    expect(await moveOf(framed, { ...PHONE, sheet: { layout: 'bottom', height: 481 } })).toMatchObject({
      padding: { bottom: 504 }
    });
  });

  it('keeps 60 px on every side and the panel width plus 60 on the left, on a large screen', async () => {
    expect(await moveOf(framed, LARGE)).toMatchObject({ padding: { top: 60, right: 60, bottom: 60, left: 460 } });
  });

  it('can be left out of the animation', async () => {
    expect(await moveOf(framed, PHONE)).toMatchObject({ essential: false });
  });
});

const MARAIS_OUTLINE: readonly Coordinates[] = [
  { longitude: 2.35, latitude: 48.852 },
  { longitude: 2.37, latitude: 48.855 },
  { longitude: 2.362, latitude: 48.866 },
  { longitude: 2.35, latitude: 48.852 }
];

describe('the flight to a view', () => {
  it('flies to the centre of the view', async () => {
    expect(await moveOf({ kind: 'view', at: LOUVRE, zoom: 15 }, PHONE)).toMatchObject({ kind: 'flight', center: LOUVRE });
  });

  it('shows the zoom of the view, even farther than the map', async () => {
    expect(await moveOf({ kind: 'view', at: LOUVRE, zoom: 11 }, PHONE)).toMatchObject({ zoom: 11 });
  });

  it('flies in 800 ms', async () => {
    expect(await moveOf({ kind: 'view', at: LOUVRE, zoom: 15 }, PHONE)).toMatchObject({ duration: 800 });
  });
});

describe('the frame of a district without an outline', () => {
  it('flies to the district', async () => {
    expect(await moveOf({ kind: 'district', at: LOUVRE }, PHONE)).toMatchObject({ kind: 'flight', center: LOUVRE });
  });

  it('shows the district at zoom 14.3', async () => {
    expect(await moveOf({ kind: 'district', at: LOUVRE }, { ...PHONE, zoom: 18 })).toMatchObject({ zoom: 14.3 });
  });

  it('flies in 900 ms', async () => {
    expect(await moveOf({ kind: 'district', at: LOUVRE }, PHONE)).toMatchObject({ duration: 900 });
  });

  it('sets the district right above a short sheet', async () => {
    expect(
      await moveOf({ kind: 'district', at: LOUVRE }, { ...PHONE, sheet: { layout: 'bottom', height: 110 } })
    ).toMatchObject({ offset: { down: -19 } });
  });
});

describe('the frame of a district with its outline', () => {
  it('fits the outline of the district', async () => {
    expect(await moveOf({ kind: 'district', at: LOUVRE, outline: MARAIS_OUTLINE }, PHONE)).toMatchObject({
      kind: 'fit',
      bounds: { west: 2.35, south: 48.852, east: 2.37, north: 48.866 }
    });
  });

  it('zooms in no closer than 14.3', async () => {
    expect(await moveOf({ kind: 'district', at: LOUVRE, outline: MARAIS_OUTLINE }, PHONE)).toMatchObject({ maxZoom: 14.3 });
  });

  it('fits in 900 ms', async () => {
    expect(await moveOf({ kind: 'district', at: LOUVRE, outline: MARAIS_OUTLINE }, PHONE)).toMatchObject({ duration: 900 });
  });

  it('keeps 40 px around the outline, above a bottom sheet and under the top bar', async () => {
    expect(await moveOf({ kind: 'district', at: LOUVRE, outline: MARAIS_OUTLINE }, PHONE)).toMatchObject({
      padding: { top: 112, right: 40, bottom: 408, left: 40 }
    });
  });

  it('keeps 40 px around the outline, beside a side panel', async () => {
    expect(await moveOf({ kind: 'district', at: LOUVRE, outline: MARAIS_OUTLINE }, LARGE)).toMatchObject({
      padding: { top: 40, right: 40, bottom: 40, left: 440 }
    });
  });
});
