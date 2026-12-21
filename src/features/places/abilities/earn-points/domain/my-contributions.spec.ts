import { lastValueFrom, type Observable, of, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Badge, BadgeProgress } from './badges';
import type { Counted, Kind } from './counted';
import { type Contributions, myContributions } from './my-contributions';

const counted = (kind: Kind, extra: Partial<Counted> = {}): Counted => ({
  kind,
  place: 'cafe-des-lilas',
  day: '2026-12-21',
  points: 1,
  ...extra
});

const times = (count: number, made: (index: number) => Counted): readonly Counted[] =>
  Array.from({ length: count }, (_, index) => made(index));

type Shown = { readonly kept: readonly Counted[]; readonly seen?: number; readonly opened?: true };

const shownOf = async ({ kept, seen = 0, opened }: Shown): Promise<readonly Contributions[]> =>
  lastValueFrom(
    myContributions({
      keptContributions: () => of(kept),
      keptSeen: () => of(seen, seen + 1),
      keepSeen: (count): Observable<unknown> => of(count, count)
    })({ changes: of('reviewed'), openings: opened === true ? of('opened') : of() }).pipe(toArray())
  );

const lastOf = async (shown: Shown): Promise<Contributions | undefined> => (await shownOf(shown)).at(-1);

const badgeOf = async (kept: readonly Counted[], badge: Badge): Promise<BadgeProgress | undefined> =>
  (await lastOf({ kept }))?.badges.find((progress) => progress.badge === badge);

const inParis = (postalCode: string): Partial<Counted> => ({ postalCode, addressLocality: 'Paris' });

describe('« Mes contributions »', () => {
  it('shows at once, then after each change', async () => {
    expect(await shownOf({ kept: [] })).toHaveLength(2);
  });

  it('counts the contributions of each kind', async () => {
    expect(
      (await lastOf({ kept: [counted('review'), counted('hours'), counted('hours'), counted('report')] }))?.counts
    ).toStrictEqual({ review: 1, report: 1, correction: 0, hours: 2 });
  });

  it('tells the points, the level and what comes next', async () => {
    const shown = await lastOf({ kept: [counted('hours', { points: 6 })] });
    expect([shown?.total, shown?.level, shown?.progress]).toStrictEqual([
      6,
      'ferryman',
      { level: 'lookout', missing: 14, share: 1 / 15 }
    ]);
  });

  it('lists the nine badges in their order', async () => {
    expect((await lastOf({ kept: [] }))?.badges.map(({ badge }) => badge).join(' ')).toBe(
      'guardian sentinel cartographer gourmet explorer neighbourhood culture coffee night'
    );
  });

  it('counts a badge up to its goal', async () => {
    const progress = await badgeOf(
      times(12, () => counted('report')),
      'sentinel'
    );
    expect([progress?.count, progress?.goal, progress?.earned]).toStrictEqual([5, 5, true]);
  });
});

describe('the badges of « Mes contributions »', () => {
  it.each(['museum', 'theatre', 'cinema'])('counts a review of a %s for culture', async (category) => {
    expect((await badgeOf([counted('review', { category })], 'culture'))?.count).toBe(1);
  });

  it('counts a review of a café for the coffee break', async () => {
    expect((await badgeOf([counted('review', { category: 'cafe' })], 'coffee'))?.count).toBe(1);
  });

  it.each(['bar', 'pub'])('counts a review of a %s for the night', async (category) => {
    expect((await badgeOf([counted('review', { category })], 'night'))?.count).toBe(1);
  });

  it('counts a review of a restaurant for the gourmet only', async () => {
    expect(
      (await lastOf({ kept: [counted('review', { category: 'restaurant' })] }))?.badges.map(({ count }) => count)
    ).toStrictEqual([0, 0, 0, 1, 0, 0, 0, 0, 0]);
  });

  it('counts a correction of a café for no review badge', async () => {
    expect((await badgeOf([counted('correction', { category: 'cafe' })], 'coffee'))?.count).toBe(0);
  });
});

describe('the places of « Mes contributions »', () => {
  it('tells the arrondissement of the neighbourhood', async () => {
    expect(
      await badgeOf(
        [
          counted('review', inParis('75004')),
          counted('report', inParis('75004')),
          counted('report', inParis('75004')),
          counted('review', inParis('75011')),
          counted('review', inParis('75011'))
        ],
        'neighbourhood'
      )
    ).toStrictEqual({ badge: 'neighbourhood', count: 2, goal: 5, earned: false, area: { city: 'Paris', arrondissement: 11 } });
  });

  it.each([
    ['the arrondissement of Lyon', { postalCode: '69003', addressLocality: 'Lyon' }, { city: 'Lyon', arrondissement: 3 }],
    [
      'the arrondissement of Marseille',
      { postalCode: '13008', addressLocality: 'Marseille' },
      { city: 'Marseille', arrondissement: 8 }
    ],
    [
      'the city of a neighbourhood without arrondissements',
      { postalCode: '35000', addressLocality: 'Rennes' },
      { city: 'Rennes' }
    ],
    ['the city when a city of arrondissements has no postal code', { addressLocality: 'Lyon' }, { city: 'Lyon' }]
  ])('tells %s', async (_, where, area) => {
    expect((await badgeOf([counted('review', where)], 'neighbourhood'))?.area).toStrictEqual(area);
  });

  it('counts no neighbourhood for a review without an address', async () => {
    expect(await badgeOf([counted('review')], 'neighbourhood')).toStrictEqual({
      badge: 'neighbourhood',
      count: 0,
      goal: 5,
      earned: false
    });
  });

  it('counts the cities explored', async () => {
    expect(
      (
        await badgeOf(
          [
            counted('review', inParis('75011')),
            counted('review', inParis('75012')),
            counted('review', { addressLocality: 'Lyon' }),
            counted('correction', { addressLocality: 'Marseille' })
          ],
          'explorer'
        )
      )?.count
    ).toBe(2);
  });

  it('counts the places corrected, hours included', async () => {
    expect(
      (await badgeOf([counted('correction'), counted('hours'), counted('hours', { place: 'cafe-dupuis' })], 'cartographer'))
        ?.count
    ).toBe(2);
  });
});

const tenRestaurants = times(10, () => counted('review', { category: 'restaurant' }));

describe('what « Mes contributions » shows new', () => {
  it('is a badge earned by a review since it was seen', async () => {
    expect((await lastOf({ kept: tenRestaurants, seen: 9 }))?.fresh).toBe(true);
  });

  it('is nothing when the badge was earned before it was seen', async () => {
    expect((await lastOf({ kept: tenRestaurants, seen: 9, opened: true }))?.fresh).toBe(false);
  });

  it('is nothing once seen with the badge', async () => {
    expect((await shownOf({ kept: tenRestaurants, seen: 10 })).map(({ fresh }) => fresh)).toStrictEqual([false, false]);
  });

  it('is nothing for a badge earned by opening hours', async () => {
    expect((await lastOf({ kept: times(10, () => counted('hours')) }))?.fresh).toBe(false);
  });
});

describe('opening « Mes contributions »', () => {
  it('keeps as seen every contribution counted', async () => {
    const seen: number[] = [];
    await lastValueFrom(
      myContributions({
        keptContributions: () => of(tenRestaurants),
        keptSeen: () => of(0),
        keepSeen: (count) => {
          seen.push(count);
          return of(count);
        }
      })({ changes: of(), openings: of('opened') })
    );
    expect(seen).toStrictEqual([10]);
  });
});
