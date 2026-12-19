import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Report } from '../../domain/report-place';
import { deviceReports } from './device-reports';

const NOW = new Date('2026-12-18T12:00:00.000Z');

const REPORT: Report = { reason: 'misplaced', text: 'Au coin de la rue', dateCreated: '2026-12-18T10:00:00.000Z' };

const OLD: Report = { ...REPORT, dateCreated: '2026-11-18T12:00:00.000Z' };

type Shelf = Pick<Storage, 'getItem' | 'setItem'> & { readonly written: () => string | null };

const shelfOf = (text: string | null): Shelf => {
  const kept = new BehaviorSubject(text);
  return {
    getItem: (key) => (key === 'untracked-reports' ? kept.value : null),
    setItem: (key, value): void => kept.next(key === 'untracked-reports' ? value : null),
    written: () => kept.value
  };
};

const keptFrom = (text: string | null): Promise<readonly Report[]> =>
  firstValueFrom(deviceReports({ local: shelfOf(text), now: () => NOW }).keptReports('cafe'));

describe('the reports kept on the device', () => {
  it('are none on a first visit', async () => {
    expect(await keptFrom(null)).toStrictEqual([]);
  });

  it('are read back once sent', async () => {
    const reports = deviceReports({ local: shelfOf(null), now: () => NOW });
    await firstValueFrom(reports.sendReport('cafe', REPORT));
    expect(await firstValueFrom(reports.keptReports('cafe'))).toStrictEqual([REPORT]);
  });

  it('keep the former reports of the place', async () => {
    const reports = deviceReports({ local: shelfOf(JSON.stringify({ cafe: [REPORT] })), now: () => NOW });
    await firstValueFrom(reports.sendReport('cafe', { ...REPORT, reason: 'closed' }));
    expect(await firstValueFrom(reports.keptReports('cafe'))).toHaveLength(2);
  });

  it('forget the reports of 30 days or more when one is sent', async () => {
    const local = shelfOf(JSON.stringify({ bar: [OLD], cafe: [OLD] }));
    await firstValueFrom(deviceReports({ local, now: () => NOW }).sendReport('cafe', REPORT));
    expect(local.written()).toBe(JSON.stringify({ cafe: [REPORT] }));
  });

  it('read nothing of 30 days or more', async () => {
    expect(await keptFrom(JSON.stringify({ cafe: [OLD] }))).toStrictEqual([]);
  });

  it.each([
    ['broken JSON', '{'],
    ['not a list', JSON.stringify({ cafe: REPORT })],
    ['an unknown reason', JSON.stringify({ cafe: [{ ...REPORT, reason: 'moved' }] })],
    ['a text that is not one', JSON.stringify({ cafe: [{ ...REPORT, text: 12 }] })],
    ['a text too long', JSON.stringify({ cafe: [{ ...REPORT, text: 'a'.repeat(1001) }] })],
    ['a date that is not one', JSON.stringify({ cafe: [{ ...REPORT, dateCreated: 'hier' }] })],
    ['a date of another type', JSON.stringify({ cafe: [{ ...REPORT, dateCreated: 12 }] })]
  ])('refuse %s', async (_what, text) => {
    expect(await keptFrom(text)).toStrictEqual([]);
  });

  it('accept a text of 1000 characters', async () => {
    const long = { ...REPORT, text: 'a'.repeat(1000) };
    expect(await keptFrom(JSON.stringify({ cafe: [long] }))).toStrictEqual([long]);
  });
});
