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

const layerOf = async (id: string): Promise<LayerSpecification | undefined> =>
  (await routeLayers({ chosen: ALONE, others: [] })).layers.find((layer) => layer.id === id);

const solidLine = (id: string, color: string, width: number): LayerSpecification => ({
  id,
  type: 'line',
  source: 'find-route',
  filter: ['all', ['==', ['get', 'rank'], -1], ['!', ['get', 'dotted']]],
  layout: { 'line-join': 'round', 'line-cap': 'round' },
  paint: { 'line-color': ['get', color], 'line-width': width, 'line-opacity': ['case', ['get', 'faded'], 0.3, 1] }
});

describe('the paint of the layers of the route', () => {
  it('draw the other routes under the relief, the relief under the line, and the dotted walks on top', async () => {
    expect((await routeLayers({ chosen: ALONE, others: [] })).layers.map((layer) => layer.id)).toEqual([
      'find-route-other',
      'find-route-casing',
      'find-route',
      'find-route-walk',
      'find-route-step'
    ]);
  });

  it('draw the relief wider than the line, apart from the dotted walks', async () => {
    expect(await layerOf('find-route-casing')).toEqual(solidLine('find-route-casing', 'casing', 9));
  });

  it('draw each line in the colour of its leg, apart from the dotted walks', async () => {
    expect(await layerOf('find-route')).toEqual(solidLine('find-route', 'color', 6));
  });

  it('draw the dotted walks in grey dots', async () => {
    expect(await layerOf('find-route-walk')).toEqual({
      id: 'find-route-walk',
      type: 'line',
      source: 'find-route',
      filter: ['all', ['==', ['get', 'rank'], -1], ['get', 'dotted']],
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#6F7A88',
        'line-width': 4,
        'line-dasharray': [0.1, 1.6],
        'line-opacity': ['case', ['get', 'faded'], 0.3, 1]
      }
    });
  });

  it('draw the other routes in grey', async () => {
    expect(await layerOf('find-route-other')).toEqual({
      id: 'find-route-other',
      type: 'line',
      source: 'find-route',
      filter: ['!=', ['get', 'rank'], -1],
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#A3ADBA', 'line-width': 6 }
    });
  });
});
