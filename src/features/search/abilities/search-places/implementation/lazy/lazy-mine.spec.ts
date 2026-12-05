import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { lazyMine } from './lazy-mine';

const KITSUNE: Place = {
  id: 'kitsune',
  name: 'Café Kitsuné',
  kind: 'cafe',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.337, latitude: 48.863 },
  fame: 10
};

describe('my places loaded on demand', () => {
  it('put a saved place first', async () => {
    const mine = await firstValueFrom(
      lazyMine((places) => of(() => places))(new Map([['kitsune', KITSUNE]]), [
        {
          id: 'kitsune',
          name: 'Café Kitsuné',
          coordinates: KITSUNE.coordinates,
          list: { name: 'Restos', icon: 'cup', colour: '#E0862F' }
        }
      ])
    );

    expect(mine.lead('café', KITSUNE.coordinates)([]).places).toStrictEqual([KITSUNE]);
  });
});
