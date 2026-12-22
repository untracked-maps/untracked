import { firstValueFrom, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { BikeLane } from '../../domain/show-bike-lanes';
import { bikeLanesFrom } from './bike-lanes-file';
import { idfmBikeLanes } from './idfm-bike-lanes';

const SQUARE = { west: 2.3, south: 48.85, east: 2.4, north: 48.9 };

const PATH = [
  [2.31, 48.86],
  [2.32, 48.87]
];

const exportOf = (...properties: readonly object[]): unknown => ({
  type: 'FeatureCollection',
  features: properties.map((named) => ({
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: PATH },
    properties: named
  }))
});

const lanesFrom = (...properties: readonly object[]): Promise<readonly BikeLane[]> =>
  bikeLanesFrom(async () => Response.json(exportOf(...properties)), SQUARE);

describe('bike lanes of Île-de-France Mobilités', () => {
  it('are asked for within the square only', async () => {
    const asked = new Subject<URL>();
    const url$ = firstValueFrom(asked);
    await bikeLanesFrom((url) => {
      asked.next(new URL(url));
      return Promise.resolve(Response.json(exportOf()));
    }, SQUARE);
    const { pathname, searchParams } = await url$;

    expect([pathname, ...searchParams]).toStrictEqual([
      '/api/explore/v2.1/catalog/datasets/amenagements-velo-en-ile-de-france/exports/geojson',
      ['select', 'geo_shape,ad,ag,nv'],
      ['where', 'in_bbox(geo_point_2d,48.85,2.3,48.9,2.4) and (ad is not null or ag is not null or nv="rue pietonne")']
    ]);
  });

  it('keep their path', async () => {
    expect(await lanesFrom({ ad: 'piste' })).toStrictEqual([{ kind: 'track', path: PATH }]);
  });

  it.each([
    ['piste', 'track'],
    ['piste trottoir', 'track'],
    ['voie verte', 'track'],
    ['chemin service site propre', 'track'],
    ['DSC piste', 'track'],
    ['bande', 'lane'],
    ['voie bus', 'lane'],
    ['chaucidou', 'lane'],
    ['shoulder', 'lane'],
    ['DSC', 'contraflow'],
    ['DSC bande', 'contraflow'],
    ['chemin dedie', 'shared'],
    ['autre chemin velo', 'shared'],
    ['cheminement trottoir', 'shared']
  ])('read « %s » as a %s', async (ad, kind) => {
    expect((await lanesFrom({ ad }))[0]?.kind).toBe(kind);
  });

  it.each([['goulotte'], ['contre bande'], ['une piste'], ['la voie bus'], ['sans DSC'], ['un chemin dedie']])(
    'leave out « %s »',
    async (ad) => {
      expect(await lanesFrom({ ad })).toStrictEqual([]);
    }
  );

  it('leave out a side that is not a name', async () => {
    expect(await lanesFrom({ ad: ['piste'] })).toStrictEqual([]);
  });

  it('take the most protected of both sides of the street', async () => {
    expect((await lanesFrom({ ad: 'DSC', ag: 'piste' }))[0]?.kind).toBe('track');
  });

  it('share the pedestrian streets', async () => {
    expect((await lanesFrom({ ad: null, ag: null, nv: 'rue pietonne' }))[0]?.kind).toBe('shared');
  });

  it('leave out a street that is only calm', async () => {
    expect(await lanesFrom({ ad: null, ag: null, nv: 'zone 30' })).toStrictEqual([]);
  });
});

describe('bike lanes of Île-de-France Mobilités, around the region', () => {
  const loadedIn = async (bounds: Partial<typeof SQUARE>): Promise<number> =>
    (await firstValueFrom(idfmBikeLanes(async () => Response.json(exportOf({ ad: 'piste' })))({ ...SQUARE, ...bounds })))
      .length;

  it('are asked for in the region', async () => {
    expect(await loadedIn({})).toBe(1);
  });

  it.each([
    ['west', { west: 1.3, east: 1.4 }],
    ['east', { west: 3.6, east: 3.7 }],
    ['south', { south: 48.05, north: 48.1 }],
    ['north', { south: 49.25, north: 49.3 }]
  ])('are not asked for %s of the region', async (_, bounds) => {
    expect(await loadedIn(bounds)).toBe(0);
  });
});
