import { afterEach, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import type { BikeStation } from '../../domain/show-bike-stations';
import { bikeStationTold } from './bike-station-told.presenter';

const LOCALE = getLocale;

const RIVOLI: BikeStation = {
  id: 'rivoli',
  name: 'Rivoli',
  at: { longitude: 2.36, latitude: 48.855 },
  renting: true,
  vehicles: 5
};

const NETWORK = { name: 'Vélib’', url: 'https://www.velib-metropole.fr/' };

const told = (counts: Partial<BikeStation>, locale: 'en' | 'fr' = 'en'): string => {
  overwriteGetLocale(() => locale);
  return bikeStationTold({ station: { ...RIVOLI, ...counts }, network: NETWORK }).text;
};

const IN_FRENCH: readonly (readonly [Partial<BikeStation>, RegExp])[] = [
  [{ electric: 1, docks: 12 }, /^Rivoli\u00a0: 5 vélos, dont 1 électrique · 12 places libres$/u],
  [{ vehicles: 1 }, /^Rivoli\u00a0: 1 vélo disponible$/u],
  [{ vehicles: 0, docks: 3 }, /^Rivoli\u00a0: 0 vélo · 3 places libres$/u],
  [{ renting: false }, /^Rivoli\u00a0: pas de location pour le moment$/u]
];

describe('what is told of a bike station', () => {
  afterEach(() => {
    overwriteGetLocale(LOCALE);
  });

  it.each([
    [{ electric: 1, docks: 12 }, 'Rivoli: 5 bikes, 1 is electric · 12 free docks'],
    [{ vehicles: 1, electric: 0, docks: 1 }, 'Rivoli: 1 bike, 0 are electric · 1 free dock'],
    [{ electric: 2 }, 'Rivoli: 5 bikes, 2 are electric'],
    [{ docks: 0 }, 'Rivoli: 5 bikes · 0 free docks'],
    [{ vehicles: 1 }, 'Rivoli: 1 bike available'],
    [{ vehicles: 0 }, 'Rivoli: 0 bikes available'],
    [{ renting: false, electric: 1, docks: 12 }, 'Rivoli: no rental for now']
  ])('gives only the counts known, as in %o', (counts, text) => {
    expect(told(counts)).toBe(text);
  });

  it.each(IN_FRENCH)('follows the French plural, as in %o', (counts, text) => {
    expect(told(counts, 'fr')).toMatch(text);
  });

  it('offers to open the site of the network', () => {
    const { open, url } = bikeStationTold({ station: RIVOLI, network: NETWORK });
    expect([open, url]).toEqual(['Open Vélib’', 'https://www.velib-metropole.fr/']);
  });
});
