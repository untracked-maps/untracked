import { firstValueFrom, of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { lazyWhereFinder } from './lazy-where-finder';

const GARE_DE_LYON: Place = {
  id: 'gare-de-lyon',
  kind: 'station',
  name: 'Gare de Lyon',
  fame: 80,
  coordinates: { latitude: 48.844, longitude: 2.373 },
  address: { addressCountry: 'FR', addressLocality: 'Paris', postalCode: '75012' }
};

describe('zones loaded on demand', () => {
  it('find a station even when the outlines cannot be loaded', async () => {
    const findWhere = await firstValueFrom(
      lazyWhereFinder(
        () => of([GARE_DE_LYON]),
        () => throwError(() => new Error('The districts file answered 500.'))
      )()
    );

    expect(findWhere('café gare de lyon')).toMatchObject({ what: 'café', zone: { name: 'Gare de Lyon' } });
  });
});
