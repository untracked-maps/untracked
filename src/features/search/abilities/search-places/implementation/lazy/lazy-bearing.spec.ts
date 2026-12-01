import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { lazyBearing } from './lazy-bearing';

describe('bearing loaded on demand', () => {
  it('tells whether a place bears every word typed', async () => {
    const bearsEveryWord = await firstValueFrom(lazyBearing());

    expect(
      bearsEveryWord('orsay')({
        id: 'orsay',
        name: "Musée d'Orsay",
        kind: 'museum',
        address: { postalCode: '75007', addressLocality: 'Paris', addressCountry: 'FR' },
        coordinates: { longitude: 2.3266, latitude: 48.86 },
        fame: 92
      })
    ).toBe(true);
  });
});
