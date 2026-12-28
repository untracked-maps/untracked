import { firstValueFrom, lastValueFrom, of, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Where } from '../../domain/opening-hours';
import { lazyOpeningHours, preloadedOpeningHours } from './lazy-opening-hours';

describe('opening hours read by a library loaded on demand', () => {
  it('reads the opening hours of a place', async () => {
    const reader = await firstValueFrom(lazyOpeningHours());

    expect(
      reader.readOpeningHours('24/7', {
        coordinates: { longitude: 2.35, latitude: 48.85 },
        country: { code: 'FR', region: 'Île-de-France' }
      })
    ).toBeDefined();
  });
});

const PARIS: Where = {
  coordinates: { longitude: 2.3522, latitude: 48.8566 },
  country: { code: 'FR', region: 'Île-de-France' }
};

const reader = await firstValueFrom(lazyOpeningHours());

describe('opening hours the library cannot read', () => {
  it.each(['9h-18h sauf dimanche', 'tlj 10h-19h', 'Mo-Fr 09:00-18:00 et Sa matin'])('are not given for %s', (value) => {
    expect(reader.readOpeningHours(value, PARIS)).toBeUndefined();
  });

  it('are not given for public holidays of a country the library does not know', () => {
    expect(
      reader.readOpeningHours('Mo-Fr 09:00-18:00; PH off', { ...PARIS, country: { code: 'ZZ', region: 'Nowhere' } })
    ).toBeUndefined();
  });

  it('are not given for public holidays of a place without country', () => {
    expect(reader.readOpeningHours('Mo-Fr 09:00-18:00; PH off', { coordinates: PARIS.coordinates })).toBeUndefined();
  });

  it('are not given for school holidays of a region the library does not know', () => {
    expect(
      reader.readOpeningHours('Mo-Fr 09:00-18:00; SH off', { ...PARIS, country: { code: 'FR', region: 'Nowhere' } })
    ).toBeUndefined();
  });
});

describe('opening hours preloaded once something is shown', () => {
  it('tell nothing, and only load the library', async () => {
    expect(await lastValueFrom(preloadedOpeningHours(of('shown', 'shown again')).pipe(toArray()))).toEqual([]);
  });
});
