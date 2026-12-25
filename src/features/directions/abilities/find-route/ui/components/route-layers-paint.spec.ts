import type { LayerSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import type { Itinerary } from '../../domain/itinerary';
import { routeLayers } from './route-layers';

const ALONE: Itinerary = {
  departure: new Date(0),
  arrival: new Date(0),
  distance: 400,
  legs: [
    {
      mode: 'walk',
      path: [
        { longitude: 2.31, latitude: 48.84 },
        { longitude: 2.32, latitude: 48.84 }
      ]
    }
  ]
};

const drawnIn = async (palette: 'light' | 'dark'): Promise<readonly LayerSpecification[]> =>
  (await routeLayers({ chosen: ALONE, others: [] }, palette)).layers;

const layerOf = async (id: string, palette: 'light' | 'dark' = 'light'): Promise<LayerSpecification | undefined> =>
  (await drawnIn(palette)).find((layer) => layer.id === id);

const width = (far: number, near: number): unknown => ['interpolate', ['exponential', 1.4], ['zoom'], 12, far, 18, near];

const CHOSEN = ['==', ['get', 'rank'], -1];

const OTHER = ['!=', ['get', 'rank'], -1];

const FADED = { 'line-opacity': ['case', ['get', 'faded'], 0.3, 1] };

const line = (id: string, filter: unknown, paint: Readonly<Record<string, unknown>>): unknown => ({
  id,
  type: 'line',
  source: 'find-route',
  filter,
  layout: { 'line-join': 'round', 'line-cap': 'round' },
  paint
});

const PLAIN = ['all', CHOSEN, ['!', ['get', 'dotted']]];

describe('the paint of the layers of the route', () => {
  it('draw the other routes under the route chosen, each line over its edge and its rim, and the dotted walks on top', async () => {
    expect((await drawnIn('light')).map(({ id }) => id)).toEqual([
      'find-route-other',
      'find-route-other-edge',
      'find-route-other-line',
      'find-route-rim',
      'find-route-edge',
      'find-route',
      'find-route-walk',
      'find-route-step'
    ]);
  });

  it('rim the route in pale blue, and its rides by public lines in white', async () => {
    expect(await layerOf('find-route-rim')).toEqual(
      line('find-route-rim', PLAIN, {
        'line-color': ['case', ['get', 'ridden'], '#FFFFFF', '#7FAEF2'],
        'line-width': width(7.5, 15),
        ...FADED
      })
    );
  });

  it('edge each line in its own shade', async () => {
    expect(await layerOf('find-route-edge')).toEqual(
      line('find-route-edge', PLAIN, { 'line-color': ['get', 'edge'], 'line-width': width(5.2, 11), ...FADED })
    );
  });

  it('draw each line in the colour of its leg, wider as the map comes closer', async () => {
    expect(await layerOf('find-route')).toEqual(
      line('find-route', PLAIN, { 'line-color': ['get', 'color'], 'line-width': width(3.4, 7.5), ...FADED })
    );
  });

  it('draw the dotted walks in grey dots', async () => {
    expect(await layerOf('find-route-walk')).toEqual(
      line('find-route-walk', ['all', CHOSEN, ['get', 'dotted']], {
        'line-color': '#6F7A88',
        'line-width': width(3.2, 5.5),
        'line-dasharray': [0, 1.7],
        ...FADED
      })
    );
  });
});

describe('the paint of the other routes', () => {
  it('rim them in white', async () => {
    expect(await layerOf('find-route-other')).toEqual(
      line('find-route-other', OTHER, { 'line-color': '#FFFFFF', 'line-width': width(6, 12) })
    );
  });

  it('edge them in dark grey', async () => {
    expect(await layerOf('find-route-other-edge')).toEqual(
      line('find-route-other-edge', OTHER, { 'line-color': '#7F8A98', 'line-width': width(4.16, 8.8) })
    );
  });

  it('draw them in grey, thinner than the route chosen', async () => {
    expect(await layerOf('find-route-other-line')).toEqual(
      line('find-route-other-line', OTHER, { 'line-color': '#A3ADBA', 'line-width': width(2.72, 6) })
    );
  });

  it('rim them in the ground of the dark map', async () => {
    expect(await layerOf('find-route-other', 'dark')).toMatchObject({ paint: { 'line-color': '#1E2126' } });
  });
});
