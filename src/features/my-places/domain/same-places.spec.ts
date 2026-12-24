import { describe, expect, it } from 'vitest';
import type { SavedPlace } from './place-lists';
import { heldIn, samePlacesOnce } from './same-places';

const FORTY_METRES = 0.000_36;
const SIXTY_METRES = 0.000_54;

const named = (name: string, id: string, north = 0): SavedPlace => ({
  id,
  name,
  coordinates: { latitude: 48.86 + north, longitude: 2.33 }
});

const PALAIS = named('Grand Palais', 'palais');
const LOUVRE = named('Louvre', 'louvre');

const idsOnce = (...places: readonly SavedPlace[]): readonly string[] => samePlacesOnce(places).map(({ id }) => id);

describe('a place held in many', () => {
  it('is found by its identifier, whatever its name and spot', () => {
    expect(heldIn([LOUVRE, PALAIS])(named('Palais', 'palais', 1))).toBe(true);
  });

  it('is found by its name close by, whatever its article and accents', () => {
    expect(heldIn([PALAIS, LOUVRE])(named('Le Louvré', 'other', FORTY_METRES))).toBe(true);
  });

  it('is found close to the second of two places of its name', () => {
    expect(heldIn([named('Louvre', 'far', 1), LOUVRE])(named('Louvre', 'other'))).toBe(true);
  });

  it('is not found by its name farther away', () => {
    expect(heldIn([PALAIS, LOUVRE])(named('Louvre', 'other', SIXTY_METRES))).toBe(false);
  });

  it('is not found under another name at the same spot', () => {
    expect(heldIn([PALAIS])(LOUVRE)).toBe(false);
  });
});

describe('places given several times', () => {
  it('are kept once under their identifier, the first one', () => {
    expect(samePlacesOnce([PALAIS, LOUVRE, { ...PALAIS, name: 'Palais' }])).toStrictEqual([PALAIS, LOUVRE]);
  });

  it('are kept once under their name close by, the first one', () => {
    expect(idsOnce(PALAIS, LOUVRE, named('Grand Palais', 'other', FORTY_METRES))).toStrictEqual(['palais', 'louvre']);
  });

  it('are kept apart under their name farther away', () => {
    expect(idsOnce(PALAIS, named('Grand Palais', 'other', SIXTY_METRES))).toStrictEqual(['palais', 'other']);
  });

  it('are left out when they match one left out before', () => {
    expect(
      idsOnce(PALAIS, named('Grand Palais', 'near', FORTY_METRES), named('Grand Palais', 'next', 2 * FORTY_METRES))
    ).toStrictEqual(['palais']);
  });
});
