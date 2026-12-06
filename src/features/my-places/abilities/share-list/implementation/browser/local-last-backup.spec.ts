import { firstValueFrom, ReplaySubject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { lastBackupKept, lastBackupRead } from './local-last-backup';

const storageHolding = (day: string | null): Pick<Storage, 'getItem'> => ({
  getItem: (key) => (key === 'untracked-maps.last-backup' ? day : null)
});

describe('the day of the last backup', () => {
  it('is read on this device', () => {
    expect(lastBackupRead(storageHolding('2026-12-06'))).toBe('2026-12-06');
  });

  it('is unknown before any backup', () => {
    expect(lastBackupRead(storageHolding(null))).toBeUndefined();
  });

  it('is unknown when written otherwise', () => {
    expect(lastBackupRead(storageHolding('le 2026-12-06'))).toBeUndefined();
  });

  it('is kept on this device', async () => {
    const kept = new ReplaySubject<readonly [string, string]>(1);
    lastBackupKept({ setItem: (key, value) => kept.next([key, value]) }, '2026-12-06');
    expect(await firstValueFrom(kept)).toStrictEqual(['untracked-maps.last-backup', '2026-12-06']);
  });
});
