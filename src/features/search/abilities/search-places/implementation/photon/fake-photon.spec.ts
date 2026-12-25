import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { fakePhoton } from './fake-photon';

const place = (id: string, name: string, longitude: number, latitude = 48.86): Place => ({
  id,
  name,
  kind: 'museum',
  address: {
    houseNumber: '3',
    street: 'Avenue Winston-Churchill',
    postalCode: '75008',
    addressLocality: 'Paris',
    addressCountry: 'FR'
  },
  coordinates: { longitude, latitude },
  fame: 0
});

const GRAND_PALAIS = place('grand-palais', 'Grand Palais', 2.3125);

const PETIT_PALAIS = place('petit-palais', 'Petit Palais', 2.3149);

const LOUVRE = place('louvre', 'Musée du Louvre', 2.3376);

const asked = (query: string, longitude: number, limit = 7, latitude = 48.86): string =>
  `https://photon.example/api?${new URLSearchParams({ q: query, lat: String(latitude), lon: String(longitude), limit: String(limit) }).toString()}`;

const TOWERS = [place('south', 'Tour Sud', 2.32, 48.8), place('north', 'Tour Nord', 2.31, 48.95)];

const answerTo = async (url: string, places: readonly Place[] = [LOUVRE, GRAND_PALAIS, PETIT_PALAIS]): Promise<unknown> =>
  fakePhoton(() => of(places))(url);

const namesIn = (answer: unknown): unknown =>
  typeof answer === 'object' && answer !== null && 'features' in answer && Array.isArray(answer.features)
    ? answer.features.map((feature: { readonly properties: { readonly name: string } }) => feature.properties.name)
    : answer;

describe('the fake online search', () => {
  it('answers the places that bear every word, the nearest first', async () => {
    expect(namesIn(await answerTo(asked('palais', 2.3149)))).toEqual(['Petit Palais', 'Grand Palais']);
  });

  it('answers the nearest first when the centre is west of the places', async () => {
    expect(namesIn(await answerTo(asked('palais', 2.31)))).toEqual(['Grand Palais', 'Petit Palais']);
  });

  it('answers the nearest first by latitude too', async () => {
    expect(namesIn(await answerTo(asked('tour', 2.32, 7, 48.95), TOWERS))).toEqual(['Tour Nord', 'Tour Sud']);
  });

  it('answers as many places as asked', async () => {
    expect(namesIn(await answerTo(asked('palais', 2.31, 1)))).toEqual(['Grand Palais']);
  });

  it('answers nothing without a text', async () => {
    expect(namesIn(await answerTo('https://photon.example/api?limit=7'))).toEqual([]);
  });

  it('answers nothing to a text without any word it can read', async () => {
    expect(namesIn(await answerTo(asked('🍕', 2.31)))).toEqual([]);
  });

  it('answers each place as Photon does', async () => {
    expect(await answerTo(asked('louvre', 2.33))).toEqual({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [2.3376, 48.86] },
          properties: Object.fromEntries([
            ['osm_type', 'N'],
            ['osm_id', 'louvre'],
            ['osm_key', 'tourism'],
            ['osm_value', 'museum'],
            ['name', 'Musée du Louvre'],
            ['housenumber', '3'],
            ['street', 'Avenue Winston-Churchill'],
            ['postcode', '75008'],
            ['city', 'Paris'],
            ['countrycode', 'FR']
          ])
        }
      ]
    });
  });
});
