import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { searchOnMap } from './category-on-map';
import type { KindSearch } from './search-by-type';

const SEARCHING: KindSearch = { status: 'searching', category: 'bakeries' };

describe('a category on a map covered by something else', () => {
  it('is shown as closed', async () => {
    expect(await firstValueFrom(searchOnMap(of(SEARCHING), of(true)))).toEqual({ status: 'closed' });
  });

  it('is shown as it is once uncovered', async () => {
    expect(await firstValueFrom(searchOnMap(of(SEARCHING), of(false)))).toBe(SEARCHING);
  });
});
