import { describe, expect, it } from 'vitest';
import type { FoundAddress } from '../../../domain/found';
import type { Place } from '../../../domain/place';
import { brandOf } from './brand';

const KILOMETRE_IN_DEGREES_AT_THE_EQUATOR = 1 / 111.32;

const FOURNIL: Place = {
  id: 'fournil-1',
  name: 'Fournil du Coin',
  kind: 'bakery',
  address: { postalCode: '75011', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 0, latitude: 0 },
  fame: 0
};

const away = (place: Place, kilometres: number): Place => ({
  ...place,
  id: `${place.id}-${kilometres}`,
  coordinates: { longitude: kilometres * KILOMETRE_IN_DEGREES_AT_THE_EQUATOR, latitude: 0 }
});

const ADDRESS: FoundAddress = {
  id: 'address',
  name: '12 Rue du Fournil',
  kind: 'address',
  address: { postalCode: '75011', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 0, latitude: 0 }
};

describe('the brand of the places found', () => {
  it('is the name of two shops of one kind far apart', () => {
    expect(brandOf([FOURNIL, away(FOURNIL, 1)])).toBe('Fournil du Coin');
  });

  it('is the name of places two of which only stand apart', () => {
    expect(brandOf([FOURNIL, away(FOURNIL, 0.3), away(FOURNIL, 0.6)])).toBe('Fournil du Coin');
  });

  it('is the spelling the places bear most often', () => {
    expect(brandOf([{ ...FOURNIL, name: 'FOURNIL DU COIN' }, away(FOURNIL, 1), away(FOURNIL, 2)])).toBe('Fournil du Coin');
  });

  it('is the first spelling when two are borne as often', () => {
    expect(brandOf([{ ...FOURNIL, name: 'FOURNIL DU COIN' }, away(FOURNIL, 1)])).toBe('FOURNIL DU COIN');
  });
});

describe('the places of a brand', () => {
  it('count the places bearing the name of the first only', () => {
    expect(brandOf([FOURNIL, { ...away(FOURNIL, 1), name: 'Fournil du Parc' }])).toBeUndefined();
  });

  it('are mostly of one kind, enough to make a brand', () => {
    expect(brandOf([FOURNIL, away(FOURNIL, 1), { ...away(FOURNIL, 2), kind: 'bar' }])).toBe('Fournil du Coin');
  });

  it('are of no kind most of them are of, too mixed to make a brand', () => {
    expect(brandOf([FOURNIL, { ...away(FOURNIL, 1), kind: 'bar' }])).toBeUndefined();
  });
});

describe('no brand', () => {
  it('is found for places half a kilometre apart', () => {
    expect(brandOf([FOURNIL, away(FOURNIL, 0.5)])).toBeUndefined();
  });

  it('is found for a single place', () => {
    expect(brandOf([FOURNIL])).toBeUndefined();
  });

  it('is found when nothing is found', () => {
    expect(brandOf([])).toBeUndefined();
  });

  it('is found when the first found is an address', () => {
    expect(brandOf([ADDRESS, FOURNIL, away(FOURNIL, 1)])).toBeUndefined();
  });

  it('is found when the first found is a place of worship', () => {
    expect(
      brandOf([
        { ...FOURNIL, kind: 'place-of-worship' },
        { ...away(FOURNIL, 1), kind: 'place-of-worship' }
      ])
    ).toBeUndefined();
  });

  it('is found among a shop and a museum', () => {
    expect(brandOf([FOURNIL, { ...away(FOURNIL, 1), kind: 'museum' }])).toBeUndefined();
  });

  it('is found among a shop and an address bearing its name', () => {
    expect(
      brandOf([FOURNIL, { ...ADDRESS, name: 'Fournil du Coin', coordinates: away(FOURNIL, 1).coordinates }])
    ).toBeUndefined();
  });
});
