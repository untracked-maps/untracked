import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { taggedPlaces } from './tagged-places';

const AT = { latitude: 48.85, longitude: 2.35 };

describe('the places around, read from their tags', () => {
  it('keep their kind and their opening hours', async () => {
    expect(
      await firstValueFrom(
        taggedPlaces(() =>
          of([
            {
              id: 'cafe-a',
              name: 'Café A',
              kind: 'cafe',
              coordinates: AT,
              tags: Object.fromEntries([['opening_hours', 'Mo-Su 08:00-20:00']])
            }
          ])
        )()
      )
    ).toStrictEqual([{ id: 'cafe-a', name: 'Café A', kind: 'cafe', coordinates: AT, openingHours: 'Mo-Su 08:00-20:00' }]);
  });

  it('leave out what their tags do not tell', async () => {
    expect(await firstValueFrom(taggedPlaces(() => of([{ id: 'a', name: 'A', coordinates: AT, tags: {} }]))())).toStrictEqual([
      { id: 'a', name: 'A', coordinates: AT }
    ]);
  });
});
