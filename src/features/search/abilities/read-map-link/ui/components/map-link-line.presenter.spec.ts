import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { lineOf } from './map-link-line.presenter';

const AT = { latitude: 48.854_04, longitude: 2.332_63 };

const FLORE: Place = {
  id: 'flore',
  name: 'Café de Flore',
  kind: 'cafe',
  address: { postalCode: '75006', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: AT,
  fame: 0
};

describe('the line of a pasted link', () => {
  it('names the place the link points to', () => {
    expect(lineOf({ kind: 'place', place: FLORE })).toMatchObject({ kind: 'choice', name: 'Café de Flore' });
  });

  it('says the place is the one of the link', () => {
    expect(lineOf({ kind: 'place', place: FLORE })).toMatchObject({ details: 'Place of the pasted link' });
  });

  it('offers a shared position for a spot', () => {
    expect(lineOf({ kind: 'pin', at: AT, name: 'Chez Gladines' })).toMatchObject({ kind: 'choice', name: 'Shared position' });
  });

  it('gives the name the link gives to the spot', () => {
    expect(lineOf({ kind: 'pin', at: AT, name: 'Chez Gladines' })).toMatchObject({ details: 'Chez Gladines' });
  });

  it('calls a spot without a name the spot of the link', () => {
    expect(lineOf({ kind: 'pin', at: AT })).toMatchObject({ details: 'Spot of the pasted link' });
  });

  it('offers to move the map to a view', () => {
    expect(lineOf({ kind: 'view', at: AT, zoom: 15 })).toMatchObject({
      kind: 'choice',
      name: 'Spot of the pasted link',
      details: 'Move the map'
    });
  });

  it('offers to search a name', () => {
    expect(lineOf({ kind: 'name', name: 'Café de Flore' })).toMatchObject({
      kind: 'choice',
      name: 'Café de Flore',
      details: 'Search this name'
    });
  });

  it('keeps the link to choose', () => {
    expect(lineOf({ kind: 'name', name: 'Café de Flore' })).toMatchObject({ link: { kind: 'name', name: 'Café de Flore' } });
  });

  it('says a short link cannot be read', () => {
    expect(lineOf({ kind: 'short' })).toEqual({
      kind: 'note',
      text: 'This short link does not hold the position, and we do not ask Google for it. Paste the full link or the coordinates instead.'
    });
  });
});
