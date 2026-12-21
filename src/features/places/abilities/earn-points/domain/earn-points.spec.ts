import { lastValueFrom, NEVER, type Observable, of, Subject, throwError, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Counted, Kind } from './counted';
import { type Contribution, earnPoints, type Gain } from './earn-points';

const TODAY = '2026-12-20';

const PLACE = { latitude: 48.8566, longitude: 2.3522 };

const PARIS_11 = { postalCode: '75011', addressLocality: 'Paris' };

const NEAR = { latitude: 48.857, longitude: 2.3522 };

const JUST_BEYOND = { latitude: 48.8575, longitude: 2.3522 };

const contribution = (kind: Kind): Contribution => ({ kind, place: 'cafe-des-lilas', coordinates: PLACE });

const counted = (points: number, day = TODAY, kind: Kind = 'correction'): Counted => ({
  kind,
  place: 'boulangerie-des-pins',
  day,
  points
});

type Keeping = { readonly kept?: Observable<readonly Counted[]>; readonly keep?: Observable<unknown> };

const gainsOf = (
  { kept = of([]), keep = of('kept') }: Keeping,
  positions: Observable<{ latitude: number; longitude: number } | undefined>,
  ...kinds: readonly Kind[]
): Promise<readonly Gain[]> =>
  lastValueFrom(
    earnPoints({ keptContributions: () => kept, keepContribution: () => keep, today: () => TODAY })({
      contributions: of(...kinds.map(contribution)),
      positions
    }).pipe(toArray())
  );

type Position = { latitude: number; longitude: number } | undefined;

const gainOf = async (
  keeping: Keeping,
  kind: Kind,
  position: Observable<Position> = of(undefined)
): Promise<Gain | undefined> => (await gainsOf(keeping, position, kind))[0];

describe('a contribution', () => {
  it('earns its points, its total and what comes next', async () => {
    expect(await gainOf({ kept: of([counted(3)]) }, 'report')).toStrictEqual({
      status: 'earned',
      kind: 'report',
      points: 2,
      onTheSpot: false,
      total: 5,
      reached: 'ferryman',
      progress: { level: 'lookout', missing: 15, share: 0 },
      reviews: 0,
      badge: { status: 'progress', progress: { badge: 'sentinel', count: 1, goal: 5, earned: false } }
    });
  });

  it('tells how far it went towards the next level', async () => {
    const gain = await gainOf({ kept: of([counted(6)]) }, 'hours');
    expect(gain?.status === 'earned' ? gain.progress : undefined).toStrictEqual({
      level: 'lookout',
      missing: 9,
      share: 6 / 15
    });
  });

  it('counts the reviews made, this one included', async () => {
    const gain = await gainOf({ kept: of([counted(1, TODAY, 'review'), counted(3)]) }, 'review');
    expect(gain?.status === 'earned' ? gain.reviews : undefined).toBe(2);
  });

  it('earns twice as many points within 100 metres of the place', async () => {
    const gain = await gainOf({}, 'correction', of(NEAR));
    expect(gain?.status === 'earned' ? [gain.points, gain.onTheSpot] : []).toStrictEqual([6, true]);
  });

  it('earns its points alone from 100 metres of the place', async () => {
    const gain = await gainOf({}, 'correction', of(JUST_BEYOND));
    expect(gain?.status === 'earned' ? [gain.points, gain.onTheSpot] : []).toStrictEqual([3, false]);
  });

  it('earns its points at the position last known when it is made', async () => {
    const positions = new Subject<{ latitude: number; longitude: number } | undefined>();
    const contributions = new Subject<Contribution>();
    const gains = lastValueFrom(
      earnPoints({ keptContributions: () => of([]), keepContribution: () => of('kept'), today: () => TODAY })({
        contributions,
        positions
      }).pipe(toArray())
    );
    positions.next(NEAR);
    contributions.next(contribution('review'));
    positions.next(undefined);
    contributions.next(contribution('review'));
    contributions.complete();
    expect((await gains).map((gain) => (gain.status === 'earned' ? gain.points : 0))).toStrictEqual([2, 1]);
  });

  it('earns its points before any position is known', async () => {
    const gain = await gainOf({}, 'review', NEVER);
    expect(gain?.status === 'earned' ? gain.points : 0).toBe(1);
  });
});

describe('a contribution kept', () => {
  it.each([
    ['with its place', { category: 'cafe', address: PARIS_11 }, { category: 'cafe', ...PARIS_11 }],
    ['with no place to tell', {}, {}]
  ])('keeps what it earned, dated today, %s', async (_, place, where) => {
    const kept: Counted[] = [];
    await lastValueFrom(
      earnPoints({
        keptContributions: () => of([]),
        keepContribution: (one) => {
          kept.push(one);
          return of('kept');
        },
        today: () => TODAY
      })({ contributions: of({ ...contribution('hours'), ...place }), positions: of(undefined) }).pipe(toArray())
    );
    expect(kept).toStrictEqual([{ kind: 'hours', place: 'cafe-des-lilas', day: TODAY, points: 5, ...where }]);
  });

  it('is the 20th of the day and still counts', async () => {
    const gain = await gainOf({ kept: of(Array.from({ length: 19 }, () => counted(1))) }, 'review');
    expect(gain?.status).toBe('earned');
  });

  it('beyond the 20th of the day earns nothing', async () => {
    expect(await gainOf({ kept: of(Array.from({ length: 20 }, () => counted(1))) }, 'review')).toStrictEqual({
      status: 'uncounted',
      kind: 'review'
    });
  });

  it('counts only the contributions of the day', async () => {
    const gain = await gainOf({ kept: of(Array.from({ length: 20 }, () => counted(1, '2026-12-19'))) }, 'review');
    expect(gain?.status).toBe('earned');
  });

  it('earns nothing when the device cannot keep it', async () => {
    expect((await gainOf({ keep: throwError(() => new Error('full')) }, 'review'))?.status).toBe('uncounted');
  });

  it('earns nothing when the device cannot read what it kept', async () => {
    expect((await gainOf({ kept: throwError(() => new Error('broken')) }, 'review'))?.status).toBe('uncounted');
  });

  it('reads what was kept once for each contribution', async () => {
    const reads: string[] = [];
    await lastValueFrom(
      earnPoints({
        keptContributions: () => {
          reads.push('read');
          return of([], [counted(9)]);
        },
        keepContribution: () => of('kept', 'kept again'),
        today: () => TODAY
      })({ contributions: of(contribution('review'), contribution('report')), positions: of(undefined) }).pipe(toArray())
    );
    expect(reads).toHaveLength(2);
  });

  it('earns once, however many times the device answers', async () => {
    const gains = await gainsOf({ kept: of([], [counted(9)]), keep: of('kept', 'kept again') }, of(undefined), 'review');
    expect(gains).toHaveLength(1);
  });
});

describe('a level', () => {
  it('reaching no new level tells none', async () => {
    const gain = await gainOf({ kept: of([counted(5)]) }, 'review');
    expect(gain?.status === 'earned' ? gain.reached : 'lookout').toBeUndefined();
  });

  it('at the highest level tells no next level', async () => {
    const gain = await gainOf({ kept: of([counted(50)]) }, 'review');
    expect(gain?.status === 'earned' ? gain.progress : 'none').toBeUndefined();
  });
});
