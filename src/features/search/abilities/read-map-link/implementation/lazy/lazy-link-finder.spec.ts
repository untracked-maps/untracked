import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { lazyLinkFinder } from './lazy-link-finder';

describe('the reading of links loaded on demand', () => {
  it('finds the place a Google Maps link points to', async () => {
    const flore = {
      id: 'flore',
      name: 'Café de Flore',
      kind: 'cafe',
      address: { postalCode: '75006', addressLocality: 'Paris', addressCountry: 'FR' },
      coordinates: { latitude: 48.854_04, longitude: 2.332_63 },
      fame: 0
    } as const;
    const findLink = await firstValueFrom(lazyLinkFinder(() => of([flore]))());

    expect(findLink(`https://maps.apple.com/?ll=48.85404,2.33263&q=${encodeURIComponent('Café de Flore')}`)).toEqual({
      kind: 'place',
      place: flore
    });
  });
});
