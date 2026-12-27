import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { RecentPlace } from '../../domain/recent-searches';
import { localRecents } from './local-recents';

const GLADINES: RecentPlace = {
  id: 'gladines',
  name: 'Chez Gladines',
  kind: 'shared-spot',
  coordinates: { longitude: 2.36, latitude: 48.83 }
};

const readFrom = (stored: unknown): Promise<readonly RecentPlace[]> =>
  firstValueFrom(
    localRecents({
      getItem: () => JSON.stringify([stored]),
      setItem: () => undefined,
      removeItem: () => undefined
    }).storedRecents()
  );

describe('a shared position kept among the recent searches', () => {
  it('is read without an address', async () => {
    expect(await readFrom(GLADINES)).toStrictEqual([GLADINES]);
  });

  it('is skipped when its address is not one', async () => {
    expect(await readFrom({ ...GLADINES, address: null })).toEqual([]);
  });
});
