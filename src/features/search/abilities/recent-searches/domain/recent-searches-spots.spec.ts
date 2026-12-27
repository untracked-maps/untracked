import { lastValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type RecentPlace, recentSearches } from './recent-searches';

const GLADINES: RecentPlace = {
  id: 'gladines',
  name: 'Chez Gladines',
  kind: 'shared-spot',
  coordinates: { longitude: 2.36, latitude: 48.83 }
};

describe('recent searches, with a shared position', () => {
  it('keep it without an address', async () => {
    const recents$ = recentSearches({ storedRecents: () => of([]), storeRecents: () => of(undefined) })({
      chosen: of(GLADINES),
      cleared: of(),
      restored: of()
    });
    expect(await lastValueFrom(recents$)).toStrictEqual([GLADINES]);
  });
});
