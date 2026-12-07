import type { LayerSpecification, SourceSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import type { Itinerary } from '../../domain/itinerary';
import { routeLayers } from './route-layers';

const START = { longitude: 2.33, latitude: 48.86 };
const CORNER = { longitude: 2.34, latitude: 48.86 };
const STATION = { longitude: 2.34, latitude: 48.87 };

const WALK: Itinerary = {
  departure: new Date(0),
  arrival: new Date(0),
  distance: 900,
  legs: [{ mode: 'walk', path: [START, CORNER] }]
};

const TRANSIT: Itinerary = { ...WALK, legs: [...WALK.legs, { mode: 'transit', path: [CORNER, STATION] }] };

const sourceOf = async (route: Itinerary): Promise<SourceSpecification | undefined> =>
  (await routeLayers(route)).sources['find-route'];

const layerOf = async (id: string): Promise<LayerSpecification | undefined> =>
  (await routeLayers(WALK)).layers.find((layer) => layer.id === id);

type Line = {
  readonly type: 'Feature';
  readonly properties: { readonly dotted: boolean };
  readonly geometry: { readonly type: 'LineString'; readonly coordinates: readonly (readonly number[])[] };
};

const lineOf = (dotted: boolean, coordinates: readonly (readonly number[])[]): Line => ({
  type: 'Feature',
  properties: { dotted },
  geometry: { type: 'LineString', coordinates }
});

describe('the layers of the route', () => {
  it('draw a walk alone as a plain line', async () => {
    expect(await sourceOf(WALK)).toEqual({
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [
          lineOf(false, [
            [2.33, 48.86],
            [2.34, 48.86]
          ])
        ]
      }
    });
  });

  it('dot the walks of a transit route', async () => {
    expect(await sourceOf(TRANSIT)).toEqual({
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [
          lineOf(true, [
            [2.33, 48.86],
            [2.34, 48.86]
          ]),
          lineOf(false, [
            [2.34, 48.86],
            [2.34, 48.87]
          ])
        ]
      }
    });
  });

  it('draw the relief under the line, and the dotted walks on top', async () => {
    expect((await routeLayers(WALK)).layers.map((layer) => layer.id)).toEqual([
      'find-route-casing',
      'find-route',
      'find-route-walk'
    ]);
  });

  it('draw the relief wider than the line, apart from the dotted walks', async () => {
    expect(await layerOf('find-route-casing')).toEqual({
      id: 'find-route-casing',
      type: 'line',
      source: 'find-route',
      filter: ['!', ['get', 'dotted']],
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#7FAEF2', 'line-width': 9 }
    });
  });

  it('draw the line in blue, apart from the dotted walks', async () => {
    expect(await layerOf('find-route')).toEqual({
      id: 'find-route',
      type: 'line',
      source: 'find-route',
      filter: ['!', ['get', 'dotted']],
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#1F66E5', 'line-width': 6 }
    });
  });

  it('draw the dotted walks in grey dots', async () => {
    expect(await layerOf('find-route-walk')).toEqual({
      id: 'find-route-walk',
      type: 'line',
      source: 'find-route',
      filter: ['get', 'dotted'],
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#6F7A88', 'line-width': 4, 'line-dasharray': [0.1, 1.6] }
    });
  });
});
