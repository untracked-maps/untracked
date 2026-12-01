import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { brandOf, offersSuggestions, placesOf } from './search-options.presenter';

const LOUVRE: Place = {
  id: 'louvre',
  name: 'Musée du Louvre',
  kind: 'museum',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.35, latitude: 48.85 },
  fame: 0
};

describe('options of a search', () => {
  it('are the places found', () => {
    expect(placesOf({ kind: 'found', query: 'louvre', places: [LOUVRE], from: LOUVRE.coordinates })).toEqual([LOUVRE]);
  });

  it('are none while searching', () => {
    expect(placesOf({ kind: 'searching', query: 'louvre' })).toEqual([]);
  });
});

describe('suggestions of a search', () => {
  it('are offered while the field is open and nothing is searched', () => {
    expect(offersSuggestions(true, { kind: 'idle' })).toBe(true);
  });

  it('are not offered while the field is closed', () => {
    expect(offersSuggestions(false, { kind: 'idle' })).toBe(false);
  });

  it('are offered before anything is searched', () => {
    expect(offersSuggestions(true, undefined)).toBe(true);
  });

  it('give way to the search once the visitor types', () => {
    expect(offersSuggestions(true, { kind: 'searching', query: 'louvre' })).toBe(false);
  });
});

describe('brand of a search', () => {
  it('is the brand of the places found', () => {
    expect(brandOf({ kind: 'found', query: 'louvre', places: [LOUVRE], from: LOUVRE.coordinates, brand: 'Louvre' })).toBe(
      'Louvre'
    );
  });

  it('is none while searching', () => {
    expect(brandOf({ kind: 'searching', query: 'louvre' })).toBeUndefined();
  });
});
