import { firstValueFrom, lastValueFrom, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Found } from '../../../../domain/found';
import { type FetchJson, photonSearch } from './photon-search';

const NEAR = { longitude: 2.35, latitude: 48.86 };

const ORIGIN = 'https://photon.example';

type Properties = Readonly<Record<string, unknown>>;

const tagged = (key: string, value: string, others: Properties = {}): Properties => ({
  ...Object.fromEntries([
    ['osm_type', 'N'],
    ['osm_id', 12],
    ['osm_key', key],
    ['osm_value', value]
  ]),
  ...others
});

const feature = (properties: Properties, geometry: unknown = { type: 'Point', coordinates: [2.31, 48.87] }): unknown => ({
  type: 'Feature',
  geometry,
  properties
});

const answering =
  (answer: unknown): FetchJson =>
  async (): Promise<unknown> =>
    answer;

const collection = (...features: readonly unknown[]): unknown => ({ type: 'FeatureCollection', features });

const foundIn = async (answer: unknown): Promise<readonly Found[]> =>
  firstValueFrom(photonSearch({ origin: ORIGIN, language: 'fr', fetchJson: answering(answer) })('palais', NEAR));

const ADDRESS: Properties = { housenumber: '12', street: 'Rue de Rivoli', postcode: '75001', city: 'Paris', countrycode: 'fr' };

const PHARMACY = tagged('amenity', 'pharmacy', { name: 'Pharmacie du Palais', ...ADDRESS });

describe('the online search, asked as Photon is', () => {
  it('asks the text near the centre of the map, seven places at most, in the language of the page', async () => {
    const echoing: FetchJson = async (url) => collection(feature({ ...PHARMACY, name: url }));
    const [found] = await firstValueFrom(
      photonSearch({ origin: ORIGIN, language: 'fr', fetchJson: echoing })('grand palais', NEAR)
    );
    expect(found?.name).toBe([`${ORIGIN}/api?q=grand+palais`, 'lat=48.86', 'lon=2.35', 'limit=7', 'lang=fr'].join('&'));
  });

  it('fails when the online search fails', async () => {
    const failing: FetchJson = async () => Promise.reject(new Error('503'));
    await expect(
      lastValueFrom(photonSearch({ origin: ORIGIN, language: 'fr', fetchJson: failing })('x', NEAR).pipe(toArray()))
    ).rejects.toThrow('503');
  });
});

describe('the online search, read from Photon', () => {
  it('reads a place of a kind the app knows', async () => {
    expect(await foundIn(collection(feature(PHARMACY)))).toEqual([
      {
        id: 'N12',
        name: 'Pharmacie du Palais',
        kind: 'pharmacy',
        address: {
          houseNumber: '12',
          street: 'Rue de Rivoli',
          postalCode: '75001',
          addressLocality: 'Paris',
          addressCountry: 'FR'
        },
        coordinates: { longitude: 2.31, latitude: 48.87 },
        fame: 0
      }
    ]);
  });

  it('reads a street', async () => {
    expect(await foundIn(collection(feature(tagged('highway', 'residential', { name: 'Rue de Rivoli' }))))).toEqual([
      {
        id: 'N12',
        name: 'Rue de Rivoli',
        kind: 'street',
        address: { postalCode: '', addressLocality: '', addressCountry: '' },
        coordinates: { longitude: 2.31, latitude: 48.87 }
      }
    ]);
  });

  it('reads an address without a name', async () => {
    expect(
      (await foundIn(collection(feature(tagged('place', 'house', { housenumber: '3', street: 'Rue Vivienne' })))))[0]?.name
    ).toBe('3 Rue Vivienne');
  });

  it('leaves out a place of a kind the app does not know', async () => {
    expect(await foundIn(collection(feature(tagged('tourism', 'zoo', { name: 'Zoo du Palais', ...ADDRESS }))))).toEqual([]);
  });

  it('leaves out an address without a street', async () => {
    expect(await foundIn(collection(feature(tagged('place', 'house', { housenumber: '3' }))))).toEqual([]);
  });

  it('leaves out an address without a number', async () => {
    expect(await foundIn(collection(feature(tagged('place', 'house', { street: 'Rue Vivienne' }))))).toEqual([]);
  });

  it('reads a place with an empty name as an address', async () => {
    expect((await foundIn(collection(feature({ ...PHARMACY, name: '' }))))[0]?.name).toBe('12 Rue de Rivoli');
  });
});

describe('the online search, checked when read', () => {
  it('leaves out a feature without a point', async () => {
    expect(await foundIn(collection(feature(PHARMACY, { type: 'LineString', coordinates: [2.31, 48.87] })))).toEqual([]);
  });

  it('leaves out a point without a latitude', async () => {
    expect(await foundIn(collection(feature(PHARMACY, { type: 'Point', coordinates: [2.31] })))).toEqual([]);
  });

  it('leaves out a point without a longitude', async () => {
    expect(await foundIn(collection(feature(PHARMACY, { type: 'Point', coordinates: ['2.31', 48.87] })))).toEqual([]);
  });

  it('leaves out a point whose coordinates are no list', async () => {
    expect(await foundIn(collection(feature(PHARMACY, { type: 'Point', coordinates: 2.31 })))).toEqual([]);
  });

  it('leaves out a feature without properties', async () => {
    expect(await foundIn(collection({ type: 'Feature', geometry: { type: 'Point', coordinates: [2.31, 48.87] } }))).toEqual([]);
  });

  it('leaves out what is no feature', async () => {
    expect(await foundIn(collection('feature'))).toEqual([]);
  });

  it('refuses an answer without features', async () => {
    await expect(foundIn({ type: 'FeatureCollection' })).rejects.toThrow('FeatureCollection');
  });

  it('refuses an answer of another type', async () => {
    await expect(foundIn({ type: 'Feature', features: [] })).rejects.toThrow('FeatureCollection');
  });

  it('refuses an answer that is no object', async () => {
    await expect(foundIn(null)).rejects.toThrow('FeatureCollection');
  });
});
