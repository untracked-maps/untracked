import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import type { SearchState } from '../../domain/search-places';
import { detailsAwayOf } from './details-away.presenter';

const KILOMETRE_IN_DEGREES_AT_THE_EQUATOR = 1 / 111.32;

const FROM: SearchState = { kind: 'found', query: 'fournil', places: [], from: { longitude: 0, latitude: 0 } };

const away = (kilometres: number): Place => ({
  id: 'fournil',
  name: 'Fournil du Coin',
  kind: 'bakery',
  address: { street: 'Rue du Four', postalCode: '75006', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: kilometres * KILOMETRE_IN_DEGREES_AT_THE_EQUATOR, latitude: 0 },
  fame: 0
});

const lineOf = ({ street, postalCode, addressLocality }: Place['address']): string =>
  `${street}, ${postalCode} ${addressLocality}`;

describe('the details of a place found', () => {
  it('end with the distance of a place more than 20 km away, even with a postcode', () => {
    expect(detailsAwayOf(lineOf, FROM, 'en')(away(25))).toBe('Bakery · Rue du Four, 75006 Paris · 25 km away');
  });

  it('give no distance for a place 20 km away', () => {
    expect(detailsAwayOf(lineOf, FROM, 'en')(away(20))).toBe('Bakery · Rue du Four, 75006 Paris');
  });

  it('give the distance in whole kilometres', () => {
    expect(detailsAwayOf(lineOf, FROM, 'en')(away(21.4))).toBe('Bakery · Rue du Four, 75006 Paris · 21 km away');
  });

  it('give no distance before any place is found', () => {
    expect(detailsAwayOf(lineOf, { kind: 'idle' }, 'en')(away(25))).toBe('Bakery · Rue du Four, 75006 Paris');
  });

  it('separate the thousands of the distance as the language does', () => {
    expect(detailsAwayOf(lineOf, FROM, 'fr')(away(1200))).toBe('Bakery · Rue du Four, 75006 Paris · 1 200 km away');
  });
});
