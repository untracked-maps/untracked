import { lastValueFrom, NEVER, type Observable, of, throwError, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Ask, type Report, type Reporting, recalledReport, recentReports, reportPlace } from './report-place';

const NOW = new Date('2026-12-18T12:00:00.000Z');

const ASK: Ask = { id: 'cafe', reason: 'closed', text: '  Local vide  ' };

const REPORT: Report = { reason: 'closed', text: 'Local vide', dateCreated: '2026-12-18T12:00:00.000Z' };

const hoursAgo = (hours: number): string => new Date(NOW.getTime() - hours * 3_600_000).toISOString();

const statesOf = (answer: Observable<unknown>, ...asks: readonly Ask[]): Promise<readonly Reporting[]> =>
  lastValueFrom(reportPlace({ sendReport: () => answer, now: () => NOW })({ asked: of(...asks) }).pipe(toArray()));

const recalledOf = (
  places: Observable<string | undefined>,
  kept: Observable<readonly Report[]>,
  reporting: Observable<Reporting> = of({ status: 'idle' })
): Promise<readonly (string | undefined)[]> =>
  lastValueFrom(recalledReport({ keptReports: () => kept, now: () => NOW })({ places, reporting }).pipe(toArray()));

describe('a report asked', () => {
  it('is told sending, then sent with its trimmed message dated now', async () => {
    expect(await statesOf(of('sent'), ASK)).toStrictEqual([
      { status: 'idle' },
      { status: 'sending' },
      { status: 'sent', id: 'cafe', report: REPORT }
    ]);
  });

  it('is told failed when it cannot be kept', async () => {
    expect(
      await statesOf(
        throwError(() => new Error('full')),
        ASK
      )
    ).toStrictEqual([{ status: 'idle' }, { status: 'sending' }, { status: 'failed' }]);
  });

  it('about something else without a message is refused', async () => {
    expect(await statesOf(of('sent'), { ...ASK, reason: 'other', text: ' ' })).toStrictEqual([
      { status: 'idle' },
      { status: 'empty' }
    ]);
  });

  it('closed for good is sent without a message', async () => {
    expect((await statesOf(of('sent'), { ...ASK, text: '' })).at(-1)?.status).toBe('sent');
  });

  it('about something else is sent with a message', async () => {
    expect((await statesOf(of('sent'), { ...ASK, reason: 'other' })).at(-1)?.status).toBe('sent');
  });

  it('keeps the first 1000 characters of its message', async () => {
    const [, , sent] = await statesOf(of('sent'), { ...ASK, text: 'é'.repeat(1001) });
    expect(sent).toStrictEqual({ status: 'sent', id: 'cafe', report: { ...REPORT, text: 'é'.repeat(1000) } });
  });

  it('is sent once, at the first answer', async () => {
    expect(await statesOf(of('sent', 'sent'), ASK)).toHaveLength(3);
  });
});

describe('the recalled report', () => {
  it('is the latest of the last 30 days', async () => {
    const kept = [
      { ...REPORT, dateCreated: hoursAgo(720) },
      { ...REPORT, dateCreated: hoursAgo(2) },
      { ...REPORT, dateCreated: hoursAgo(5) }
    ];
    expect(await recalledOf(of('cafe'), of(kept))).toStrictEqual([hoursAgo(2)]);
  });

  it('is nothing without an open place', async () => {
    expect(await recalledOf(of(undefined), NEVER)).toStrictEqual([undefined]);
  });

  it('is nothing when the reports cannot be read', async () => {
    expect(
      await recalledOf(
        of('cafe'),
        throwError(() => new Error('broken'))
      )
    ).toStrictEqual([undefined]);
  });

  it('is read again once a report of the place is sent', async () => {
    const sent: Reporting = { status: 'sent', id: 'cafe', report: REPORT };
    expect(await recalledOf(of('cafe'), of([REPORT], []), of(sent))).toStrictEqual([REPORT.dateCreated, REPORT.dateCreated]);
  });

  it('is not read again for a report of another place', async () => {
    const sent: Reporting = { status: 'sent', id: 'bar', report: REPORT };
    expect(await recalledOf(of('cafe'), of([REPORT]), of(sent))).toHaveLength(1);
  });
});

describe('the recent reports', () => {
  it('leave out those of 30 days or more', () => {
    expect(recentReports([{ ...REPORT, dateCreated: hoursAgo(720) }, REPORT], NOW)).toStrictEqual([REPORT]);
  });
});
