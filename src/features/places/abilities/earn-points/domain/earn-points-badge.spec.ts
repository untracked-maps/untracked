import { lastValueFrom, of, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Told } from './badges';
import type { Counted, Kind } from './counted';
import { type Contribution, earnPoints } from './earn-points';

const PLACE = { latitude: 48.8566, longitude: 2.3522 };

const counted = (kind: Kind, place = 'cafe-des-lilas'): Counted => ({ kind, place, day: '2026-12-20', points: 1 });

const contribution = (kind: Kind): Contribution => ({
  kind,
  place: 'cafe-dupuis',
  coordinates: PLACE,
  category: 'cafe',
  address: { postalCode: '75011', addressLocality: 'Paris' }
});

const toldOf = async (kept: readonly Counted[], kind: Kind): Promise<Told | undefined> => {
  const [gain] = await lastValueFrom(
    earnPoints({ keptContributions: () => of(kept), keepContribution: () => of('kept'), today: () => '2026-12-21' })({
      contributions: of(contribution(kind)),
      positions: of(undefined)
    }).pipe(toArray())
  );
  return gain?.status === 'earned' ? gain.badge : undefined;
};

describe('the badge a contribution tells', () => {
  it('is the guardian on its way for opening hours', async () => {
    expect(await toldOf([counted('hours')], 'hours')).toStrictEqual({
      status: 'progress',
      progress: { badge: 'guardian', count: 2, goal: 10, earned: false }
    });
  });

  it('is the guardian earned by the tenth opening hours', async () => {
    expect(
      await toldOf(
        Array.from({ length: 9 }, () => counted('hours')),
        'hours'
      )
    ).toStrictEqual({
      status: 'earned',
      progress: { badge: 'guardian', count: 10, goal: 10, earned: true }
    });
  });

  it('is none once the badge of its kind is earned', async () => {
    expect(
      await toldOf(
        Array.from({ length: 10 }, () => counted('hours')),
        'hours'
      )
    ).toBeUndefined();
  });

  it('is the cartographer for a correction', async () => {
    expect((await toldOf([counted('correction')], 'correction'))?.progress.count).toBe(2);
  });

  it('is the sentinel for a report', async () => {
    expect((await toldOf([], 'report'))?.progress.badge).toBe('sentinel');
  });

  it('is none for a review', async () => {
    expect(await toldOf([], 'review')).toBeUndefined();
  });
});
