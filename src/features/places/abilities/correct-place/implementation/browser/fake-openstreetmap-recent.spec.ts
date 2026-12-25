import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Correction } from '../../domain/correct-place';
import { fakeOpenStreetMap } from './fake-openstreetmap';

type Kept = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const CORRECTIONS = 'untracked-corrections';

const storageOf = (corrections: string): Kept => {
  const kept = new URLSearchParams([[CORRECTIONS, corrections]]);
  return {
    getItem: (key) => kept.get(key),
    setItem: (key, value): void => kept.set(key, value),
    removeItem: (key): void => kept.delete(key)
  };
};

const CORRECTION: Correction = { dateModified: '2026-12-18T12:00:00.000Z', changes: { name: 'Café du Canal' } };

const OLD: Correction = { ...CORRECTION, dateModified: '2026-12-13T12:00:00.000Z' };

const serviceOf = (local: Kept): ReturnType<typeof fakeOpenStreetMap> =>
  fakeOpenStreetMap({ local, session: storageOf(''), conflictsAt: [], now: () => Date.parse('2026-12-20T12:00:00Z') });

describe('a correction made 7 days ago', () => {
  it('is not kept', async () => {
    const local = storageOf(JSON.stringify({ cafe: OLD }));
    expect(await firstValueFrom(serviceOf(local).keptCorrection('cafe'))).toBeUndefined();
  });

  it('leaves the device once the correction of any place is read', async () => {
    const local = storageOf(JSON.stringify({ cafe: OLD, bar: CORRECTION }));
    await firstValueFrom(serviceOf(local).keptCorrection('museum'));
    expect(local.getItem(CORRECTIONS)).toBe(JSON.stringify({ bar: CORRECTION }));
  });

  it('leaves the device once another correction is sent', async () => {
    const local = storageOf(JSON.stringify({ cafe: OLD }));
    await firstValueFrom(serviceOf(local).sendCorrection('bar', CORRECTION));
    expect(local.getItem(CORRECTIONS)).toBe(JSON.stringify({ bar: CORRECTION }));
  });

  it('is read as none even when the device refuses to change', async () => {
    const local: Kept = {
      ...storageOf(JSON.stringify({ cafe: OLD })),
      setItem: () => {
        throw new Error('The device refuses to change.');
      }
    };
    expect(await firstValueFrom(serviceOf(local).keptCorrection('cafe'))).toBeUndefined();
  });
});

describe('the corrections of the device', () => {
  it('are not written again when none is old', async () => {
    const text = ` ${JSON.stringify({ cafe: CORRECTION })}`;
    const local = storageOf(text);
    await firstValueFrom(serviceOf(local).keptCorrection('cafe'));
    expect(local.getItem(CORRECTIONS)).toBe(text);
  });
});
