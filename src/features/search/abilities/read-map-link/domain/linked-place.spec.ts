import { describe, expect, it } from 'vitest';
import type { Place } from '../../../domain/place';
import { linkFinderOf } from './linked-place';
import type { MapLink } from './map-link';

const placeAt = (id: string, name: string, coordinates: Place['coordinates'], alternateName?: readonly string[]): Place => ({
  id,
  name,
  ...(alternateName === undefined ? {} : { alternateName }),
  kind: 'cafe',
  address: { postalCode: '75006', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates,
  fame: 0
});

const FLORE = placeAt('flore', 'Café de Flore', { latitude: 48.854_04, longitude: 2.332_63 });

const FLORE_ANNEX = placeAt('flore-annex', 'Café de Flore', { latitude: 48.8549, longitude: 2.332_63 });

const EIFFEL = placeAt('eiffel', 'Tour Eiffel', { latitude: 48.858_26, longitude: 2.2945 }, ['Eiffel Tower']);

const PLACES: readonly Place[] = [FLORE_ANNEX, FLORE, EIFFEL];

const reading = (link: MapLink | undefined) => (): MapLink | undefined => link;

const found = (link: MapLink | undefined, places: readonly Place[] = PLACES): unknown =>
  linkFinderOf(reading(link), places)('pasted text');

describe('the place a link points to', () => {
  it('is the place of that name at the point', () => {
    expect(found({ kind: 'point', at: FLORE.coordinates, name: 'Café de Flore' })).toEqual({ kind: 'place', place: FLORE });
  });

  it('is the nearest place of that name', () => {
    expect(found({ kind: 'point', at: { latitude: 48.8548, longitude: 2.332_63 }, name: 'Café de Flore' })).toEqual({
      kind: 'place',
      place: FLORE_ANNEX
    });
  });

  it('is the nearest place of that name whatever their order', () => {
    expect(
      found({ kind: 'point', at: { latitude: 48.8541, longitude: 2.332_63 }, name: 'Café de Flore' }, [FLORE, FLORE_ANNEX])
    ).toEqual({ kind: 'place', place: FLORE });
  });

  it('is found by another of its names', () => {
    expect(found({ kind: 'point', at: EIFFEL.coordinates, name: 'Eiffel Tower' })).toEqual({ kind: 'place', place: EIFFEL });
  });

  it('is found with a typo', () => {
    expect(found({ kind: 'point', at: FLORE.coordinates, name: 'Café de Flure' })).toEqual({ kind: 'place', place: FLORE });
  });
});

describe('the distance to the place a link points to', () => {
  it('is found 150 metres away', () => {
    expect(found({ kind: 'point', at: { latitude: 48.854_04 - 0.001_35, longitude: 2.332_63 }, name: 'Flore' })).toEqual({
      kind: 'place',
      place: FLORE
    });
  });

  it('is found 150 metres away, to the metre', () => {
    expect(
      found({ kind: 'point', at: { latitude: 48.854_04 - 0.001_36, longitude: 2.332_63 }, name: 'Flore' }, [FLORE])
    ).toEqual({
      kind: 'place',
      place: FLORE
    });
  });

  it('keeps the first of two places as near', () => {
    expect(
      found({ kind: 'point', at: { latitude: 48.8545, longitude: 2.332_63 }, name: 'Café de Flore' }, [
        FLORE_ANNEX,
        placeAt('flore-twin', 'Café de Flore', { latitude: 48.8541, longitude: 2.332_63 })
      ])
    ).toEqual({ kind: 'place', place: FLORE_ANNEX });
  });

  it('does not complete a short word of the name', () => {
    expect(found({ kind: 'point', at: FLORE.coordinates, name: 'Flo' })).toEqual({
      kind: 'pin',
      at: FLORE.coordinates,
      name: 'Flo'
    });
  });

  it('is not found 160 metres away', () => {
    expect(
      found({ kind: 'point', at: { latitude: 48.854_04 - 0.001_45, longitude: 2.332_63 }, name: 'Flore' }, [FLORE])
    ).toMatchObject({ kind: 'pin' });
  });

  it('is not a place bearing only some words of the name', () => {
    expect(found({ kind: 'point', at: FLORE.coordinates, name: 'Brasserie de Flore' })).toEqual({
      kind: 'pin',
      at: FLORE.coordinates,
      name: 'Brasserie de Flore'
    });
  });

  it('is not guessed without a name', () => {
    expect(found({ kind: 'point', at: FLORE.coordinates })).toEqual({ kind: 'pin', at: FLORE.coordinates });
  });
});

describe('a link to no place', () => {
  it('gives a view as it is', () => {
    expect(found({ kind: 'view', at: FLORE.coordinates, zoom: 15 })).toEqual({ kind: 'view', at: FLORE.coordinates, zoom: 15 });
  });

  it('gives a name as it is', () => {
    expect(found({ kind: 'name', name: 'Flore' })).toEqual({ kind: 'name', name: 'Flore' });
  });

  it('gives nothing for a text that is no link', () => {
    expect(found(undefined)).toBeUndefined();
  });
});
