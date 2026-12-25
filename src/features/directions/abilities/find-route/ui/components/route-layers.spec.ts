import type { SourceSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import type { Itinerary } from '../../domain/itinerary';
import { roundedCorners } from './route-geometry';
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
  (await routeLayers({ chosen, others }, 'light')).sources['find-route'];

const lineOf = (dotted: boolean, coordinates: Line['geometry']['coordinates'], { rank = -1, index = 0 } = {}): Line => ({
  type: 'Feature',
  properties: { rank, index, faded: false, dotted, color: '#1F66E5', edge: '#3F86F6', ridden: false },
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
          lineOf(
            false,
            [
              [2.34, 48.86],
              [2.34, 48.87]
            ],
            { index: 1 }
          )
        ]
      }
    });
  });

  it('dot the walks of a route on a Vélib’', async () => {
    expect(await sourceOf(SHARED)).toMatchObject(dottedLines(true, false));
  });

  it('dot the last walk of a ride once the ride is over', async () => {
    const { sources } = await routeLayers({ chosen: WALK, whole: TRANSIT, others: [] }, 'light');

    expect(sources['find-route']).toMatchObject(dottedLines(true));
  });

  it('draw the walk of a route on the visitor’s own bike as a plain line', async () => {
    expect(await sourceOf(OWN_BIKE)).toMatchObject(dottedLines(false, false));
  });
});

describe('the colours and the ranks of the lines of the route', () => {
  it('colour a ride by its line, edged in a darker shade', async () => {
    expect(await sourceOf(RIDDEN)).toMatchObject({
      data: { features: [{}, { properties: { color: '#7B3FA0', edge: '#562c70', ridden: true } }] }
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
            { rank: 1 }
          ),
          lineOf(false, [
            [2.33, 48.86],
            [2.34, 48.86]
          ])
        ]
      }
    });
  });

  it('round the corners of the line', async () => {
    const bent: Itinerary = { ...WALK, legs: [{ mode: 'walk', path: [START, CORNER, STATION] }] };
    const path = roundedCorners([START, CORNER, STATION]).map(({ longitude, latitude }) => [longitude, latitude]);
    expect(await sourceOf(bent)).toMatchObject({ data: { features: [{ geometry: { coordinates: path } }] } });
  });
});
