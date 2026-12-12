import type { LayerSpecification, SourceSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import type { Itinerary } from '../../domain/itinerary';
import { type Line, type RoutesOnMap, routeLayers } from './route-layers';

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

const SHARED: Itinerary = {
  ...WALK,
  legs: [
    ...WALK.legs,
    {
      mode: 'bike',
      path: [CORNER, STATION],
      rental: {
        systemName: 'Vélib’',
        url: 'https://www.velib-metropole.fr/',
        from: { name: 'Quai', vehiclesAvailable: 3 },
        to: { name: 'Rue', vehiclesAvailable: 1 }
      }
    }
  ]
};

const OWN_BIKE: Itinerary = { ...WALK, legs: [...WALK.legs, { mode: 'bike', path: [CORNER, STATION] }] };

const RIDDEN: Itinerary = {
  ...TRANSIT,
  legs: [
    TRANSIT.legs[0],
    {
      mode: 'transit',
      path: [CORNER, STATION],
      ride: {
        line: { kind: 'subway', name: '21', color: '7B3FA0', textColor: 'FFFFFF' },
        from: 'Quai',
        to: 'Gare',
        headsign: 'Terminus',
        departure: new Date('2026-12-07T14:00:00Z'),
        arrival: new Date('2026-12-07T14:10:00Z'),
        stops: []
      }
    }
  ]
};

type DottedLines = { readonly data: { readonly features: readonly { readonly properties: { readonly dotted: boolean } }[] } };

const dottedLines = (...lines: readonly boolean[]): DottedLines => ({
  data: { features: lines.map((line) => ({ properties: { dotted: line } })) }
});

const sourceOf = async (chosen: Itinerary, others: RoutesOnMap['others'] = []): Promise<SourceSpecification | undefined> =>
  (await routeLayers({ chosen, others })).sources['find-route'];

const layerOf = async (id: string): Promise<LayerSpecification | undefined> =>
  (await routeLayers({ chosen: WALK, others: [] })).layers.find((layer) => layer.id === id);

const lineOf = (dotted: boolean, coordinates: Line['geometry']['coordinates'], rank = -1): Line => ({
  type: 'Feature',
  properties: { rank, dotted, color: '#1F66E5', casing: '#7FAEF2' },
  geometry: { type: 'LineString', coordinates }
});

const solidLine = (id: string, color: string, width: number): LayerSpecification => ({
  id,
  type: 'line',
  source: 'find-route',
  filter: ['all', ['==', ['get', 'rank'], -1], ['!', ['get', 'dotted']]],
  layout: { 'line-join': 'round', 'line-cap': 'round' },
  paint: { 'line-color': ['get', color], 'line-width': width }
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

  it('dot the walks of a route on a Vélib’', async () => {
    expect(await sourceOf(SHARED)).toMatchObject(dottedLines(true, false));
  });

  it('draw the walk of a route on the visitor’s own bike as a plain line', async () => {
    expect(await sourceOf(OWN_BIKE)).toMatchObject(dottedLines(false, false));
  });
});

describe('the order and the paint of the layers of the route', () => {
  it('draw the other routes under the relief, the relief under the line, and the dotted walks on top', async () => {
    expect((await routeLayers({ chosen: WALK, others: [] })).layers.map((layer) => layer.id)).toEqual([
      'find-route-other',
      'find-route-casing',
      'find-route',
      'find-route-walk'
    ]);
  });

  it('colour a ride by its line, with a white relief', async () => {
    expect(await sourceOf(RIDDEN)).toMatchObject({
      data: { features: [{}, { properties: { color: '#7B3FA0', casing: '#FFFFFF' } }] }
    });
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
      paint: { 'line-color': '#6F7A88', 'line-width': 4, 'line-dasharray': [0.1, 1.6] }
    });
  });

  it('draw the other routes under the route chosen, with their rank', async () => {
    expect(await sourceOf(WALK, [{ rank: 1, route: WALK }])).toEqual({
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [
          lineOf(
            false,
            [
              [2.33, 48.86],
              [2.34, 48.86]
            ],
            1
          ),
          lineOf(false, [
            [2.33, 48.86],
            [2.34, 48.86]
          ])
        ]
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
