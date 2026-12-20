import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Counted } from '../../domain/earn-points';
import { devicePoints } from './device-points';

const COUNTED: Counted = { kind: 'hours', place: 'cafe-des-lilas', day: '2026-12-20', points: 10 };

type Shelf = Pick<Storage, 'getItem' | 'setItem'>;

const shelfOf = (stored: Readonly<Record<string, string>>): Shelf => {
  const kept = new Map(Object.entries(stored));
  return {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value): void => {
      kept.set(key, value);
    }
  };
};

const contributionsIn = (written: unknown): Promise<readonly Counted[]> =>
  firstValueFrom(devicePoints(shelfOf({ 'untracked-contributions': JSON.stringify(written) })).keptContributions());

describe('the contributions kept on the device', () => {
  it('are none on a first visit', async () => {
    expect(await firstValueFrom(devicePoints(shelfOf({})).keptContributions())).toStrictEqual([]);
  });

  it('are read back once kept, after the former ones', async () => {
    const points = devicePoints(shelfOf({ 'untracked-contributions': JSON.stringify([COUNTED]) }));
    await firstValueFrom(points.keepContribution({ ...COUNTED, kind: 'review', points: 1 }));
    expect(await firstValueFrom(points.keptContributions())).toStrictEqual([
      COUNTED,
      { ...COUNTED, kind: 'review', points: 1 }
    ]);
  });

  it('are none when what is kept is not a list', async () => {
    expect(await contributionsIn({ hours: COUNTED })).toStrictEqual([]);
  });

  it('are none when what is kept cannot be read', async () => {
    expect(await firstValueFrom(devicePoints(shelfOf({ 'untracked-contributions': '[{' })).keptContributions())).toStrictEqual(
      []
    );
  });

  it('leave out what is not a contribution', async () => {
    expect(
      await contributionsIn([
        COUNTED,
        { ...COUNTED, kind: 'photo' },
        { ...COUNTED, place: 12 },
        { ...COUNTED, day: 20_261_220 },
        { ...COUNTED, day: 'today 2026-12-20' },
        { ...COUNTED, day: '2026-12-20 today' },
        { ...COUNTED, points: 1.5 },
        { ...COUNTED, points: 0 },
        { ...COUNTED, points: '5' },
        null
      ])
    ).toStrictEqual([COUNTED]);
  });

  it('accept a contribution of a single point', async () => {
    expect(await contributionsIn([{ ...COUNTED, points: 1 }])).toStrictEqual([{ ...COUNTED, points: 1 }]);
  });
});
