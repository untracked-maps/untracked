import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import type { KindSearch } from '../../domain/search-by-type';
import { statusOf, subtitleOf } from './kind-search-status.presenter';

const BAKERY: Place = {
  id: 'bakery',
  name: 'Boulangerie Garcia',
  kind: 'bakery',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.35, latitude: 48.85 },
  fame: 0
};

const IN_BASTILLE: KindSearch = {
  status: 'found',
  category: 'bakeries',
  places: [BAKERY],
  framed: true,
  zone: { name: 'Bastille', center: BAKERY.coordinates, bounds: { west: 2.3, south: 48.8, east: 2.4, north: 48.9 } }
};

describe('status of a search by type', () => {
  it('is silent while closed', () => {
    expect(statusOf({ status: 'closed' })).toBe('');
  });

  it('tells the visitor it is searching', () => {
    expect(statusOf({ status: 'searching', category: 'bakeries' })).toBe('Searching…');
  });

  it('tells the visitor the places of a name come from them', () => {
    expect(
      statusOf({ status: 'found', category: 'named', name: 'garcia', fromYou: true, places: [BAKERY], framed: true })
    ).toBe('The nearest to you first');
  });

  it('tells the visitor the places of a name come by distance', () => {
    expect(
      statusOf({ status: 'found', category: 'named', name: 'garcia', fromYou: false, places: [BAKERY], framed: true })
    ).toBe('By distance');
  });

  it('counts the places found', () => {
    expect(
      statusOf({ status: 'found', category: 'bakeries', places: [BAKERY, { ...BAKERY, id: 'other' }], framed: true })
    ).toBe('2 places near the centre of the map, the nearest first.');
  });

  it('tells the visitor a single place is found', () => {
    expect(statusOf({ status: 'found', category: 'bakeries', places: [BAKERY], framed: true })).toBe(
      '1 place near the centre of the map.'
    );
  });

  it('tells the visitor no such place is near', () => {
    expect(statusOf({ status: 'none-near', category: 'bakeries' })).toBe(
      'None in this area. Move the map to search elsewhere.'
    );
  });

  it('tells the visitor the list is unavailable', () => {
    expect(statusOf({ status: 'unavailable', category: 'bakeries' })).toBe(
      'This list is not available right now. Try again later.'
    );
  });

  it('names the zone of a list in a zone', () => {
    expect(statusOf(IN_BASTILLE)).toBe('Bastille');
  });
});

describe('line under the title of a list', () => {
  it('tells where the places of a category are looked for', () => {
    expect(subtitleOf({ status: 'found', category: 'bakeries', places: [BAKERY], framed: true })).toBe(
      'Around the centre of the map'
    );
  });

  it('tells the visitor it is searching', () => {
    expect(subtitleOf({ status: 'searching', category: 'bakeries' })).toBe('Searching…');
  });

  it('names the zone of a list in a zone', () => {
    expect(subtitleOf(IN_BASTILLE)).toBe('Bastille');
  });

  it('tells how the places of a name are ordered', () => {
    expect(
      subtitleOf({ status: 'found', category: 'named', name: 'garcia', fromYou: false, places: [BAKERY], framed: true })
    ).toBe('By distance');
  });
});
