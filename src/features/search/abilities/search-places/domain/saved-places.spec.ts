import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Found } from '../../../domain/found';
import type { Coordinates } from '../../../domain/place';
import { mineOf } from './saved-places';
import type { SavedPlace } from './search-state';

const TOLBIAC: Coordinates = { longitude: 2.36, latitude: 48.83 };

const ADDRESS = { postalCode: '75013', addressLocality: 'Paris', addressCountry: 'FR' };

const GLADINES: SavedPlace = {
  id: 'spot:48.83,2.36',
  name: 'Chez Gladines',
  coordinates: TOLBIAC,
  kind: 'shared-spot',
  list: { name: 'Restos', icon: 'utensils', colour: '#E0862F' }
};

const RESTAURANT: Found = {
  id: 'gladines',
  name: 'Chez Gladines',
  kind: 'restaurant',
  address: ADDRESS,
  coordinates: TOLBIAC,
  fame: 0
};

const ledBy = async (saved: SavedPlace, places: readonly Found[] = []): Promise<readonly Found[]> => {
  const mine = await firstValueFrom(mineOf((indexed) => of(() => indexed))(new Map(), [saved]));
  return mine.lead('gladines', TOLBIAC)(places).places;
};

describe('a shared position saved, in the search', () => {
  it('is found without an address', async () => {
    expect(await ledBy(GLADINES)).toStrictEqual([
      { id: 'spot:48.83,2.36', name: 'Chez Gladines', kind: 'shared-spot', coordinates: TOLBIAC, fame: 0 }
    ]);
  });

  it('is found with its address when it has one', async () => {
    expect(await ledBy({ ...GLADINES, address: ADDRESS })).toEqual([
      { id: 'spot:48.83,2.36', name: 'Chez Gladines', kind: 'shared-spot', coordinates: TOLBIAC, fame: 0, address: ADDRESS }
    ]);
  });

  it('comes before the place of the same name without hiding it', async () => {
    expect((await ledBy(GLADINES, [RESTAURANT])).map(({ kind }) => kind)).toEqual(['shared-spot', 'restaurant']);
  });
});
