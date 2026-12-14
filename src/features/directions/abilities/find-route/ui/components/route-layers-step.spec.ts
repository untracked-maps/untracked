import { describe, expect, it } from 'vitest';
import type { Itinerary } from '../../domain/itinerary';
import { routeLayers } from './route-layers';

const HOME = { longitude: 2.35, latitude: 48.85 };
const STATION = { longitude: 2.36, latitude: 48.85 };
const PLATFORM = { longitude: 2.37, latitude: 48.86 };

const ROUTE: Itinerary = {
  departure: new Date(0),
  arrival: new Date(0),
  distance: 2500,
  legs: [
    { mode: 'walk', path: [HOME, STATION] },
    { mode: 'transit', path: [STATION, { longitude: 2.365, latitude: 48.855 }, PLATFORM] }
  ]
};

const fadedOf = async (step?: number): Promise<unknown> => {
  const { sources } = await routeLayers({ chosen: ROUTE, others: [], ...(step === undefined ? {} : { step }) });
  return sources['find-route'];
};

const endsOf = async (step?: number): Promise<unknown> => {
  const { sources } = await routeLayers({ chosen: ROUTE, others: [], ...(step === undefined ? {} : { step }) });
  return sources['find-route-step'];
};

const faded = (...legs: readonly boolean[]): Readonly<Record<string, unknown>> => ({
  data: { features: legs.map((leg) => ({ properties: { faded: leg } })) }
});

const pointAt = (longitude: number, latitude: number): unknown => ({
  type: 'Feature',
  properties: {},
  geometry: { type: 'Point', coordinates: [longitude, latitude] }
});

describe('a step framed on the map', () => {
  it('fades the other legs of the route', async () => {
    expect(await fadedOf(1)).toMatchObject(faded(true, false));
  });

  it('fades no leg while the whole trip is shown', async () => {
    expect(await fadedOf()).toMatchObject(faded(false, false));
  });

  it('marks both ends of its leg', async () => {
    expect(await endsOf(1)).toEqual({
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [pointAt(2.36, 48.85), pointAt(2.37, 48.86)] }
    });
  });

  it('marks no end while the whole trip is shown', async () => {
    expect(await endsOf()).toEqual({ type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  });

  it('marks no end beyond the legs of the route', async () => {
    expect(await endsOf(2)).toEqual({ type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  });

  it('draws the ends as white rounds ringed in ink, above the route', async () => {
    const { layers } = await routeLayers({ chosen: ROUTE, others: [] });
    expect(layers.at(-1)).toEqual({
      id: 'find-route-step',
      type: 'circle',
      source: 'find-route-step',
      paint: { 'circle-radius': 6, 'circle-color': '#FFFFFF', 'circle-stroke-color': '#1F2023', 'circle-stroke-width': 3 }
    });
  });
});
