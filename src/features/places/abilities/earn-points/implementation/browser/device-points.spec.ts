import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Counted } from '../../domain/counted';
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

  it('keep where a contribution was made and of what category', async () => {
    const where = { category: 'cafe', postalCode: '75011', addressLocality: 'Paris' };
    expect(await contributionsIn([{ ...COUNTED, ...where }])).toStrictEqual([{ ...COUNTED, ...where }]);
  });

  it('leave out a place of unreadable category or address', async () => {
    expect(await contributionsIn([{ ...COUNTED, category: 1, postalCode: 75_011, addressLocality: null }])).toStrictEqual([
      COUNTED
    ]);
  });
});

const seenIn = (stored: Readonly<Record<string, string>>): Promise<number> =>
  firstValueFrom(devicePoints(shelfOf(stored)).keptSeen());

describe('the contributions seen on the device', () => {
  it('are none on a first visit', async () => {
    expect(await seenIn({})).toBe(0);
  });

  it('are as many as kept the last time', async () => {
    const points = devicePoints(shelfOf({}));
    await firstValueFrom(points.keepSeen(7));
    expect(await firstValueFrom(points.keptSeen())).toBe(7);
  });

  it.each(['-2', '1.5', 'many'])('are none when %s is kept', async (seen) => {
    expect(await seenIn({ 'untracked-contributions-seen': seen })).toBe(0);
  });

  it('are one when one is kept', async () => {
    expect(await seenIn({ 'untracked-contributions-seen': '1' })).toBe(1);
  });
});
