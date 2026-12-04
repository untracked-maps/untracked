import { firstValueFrom, of, switchMap } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { lazyOnline } from './lazy-online';

const GRAND_PALAIS: Place = {
  fame: 90,
  coordinates: { longitude: 2.3125, latitude: 48.8661 },
  address: { addressCountry: 'FR', addressLocality: 'Paris', postalCode: '75008' },
  kind: 'attraction',
  name: 'Grand Palais',
  id: 'grand-palais'
};

describe('the online search loaded on demand', () => {
  it('answers the places found online', async () => {
    const answered = lazyOnline(
      () => of([GRAND_PALAIS]),
      () => false,
      'en'
    )().pipe(switchMap((ask) => ask({ query: 'grand palais', near: GRAND_PALAIS.coordinates, local: [], strong: false })));
    expect((await firstValueFrom(answered)).map(({ id }) => id)).toEqual(['Ngrand-palais']);
  });
});
