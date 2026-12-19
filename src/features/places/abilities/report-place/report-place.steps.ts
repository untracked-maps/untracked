import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { firstValueFrom, lastValueFrom, type Observable, of, take, timer } from 'rxjs';
import { type Ask, type Reason, type Report, type Reporting, recalledReport, reportPlace } from './domain/report-place';

type Read = { readonly expected: string; readonly read: string };

type Row = Readonly<Partial<Record<string, string>>>;

type Sends = {
  reports?: readonly Report[];
  sends?: number;
  sent?: Report;
};

type ReportWorld = World &
  Sends & {
    reads?: readonly Read[];
    recalled?: string | undefined;
  };

const NOW = new Date('2026-12-18T12:00:00Z');

const HOUR_IN_MILLISECONDS = 3_600_000;

const PLACE = 'cafe-des-lilas';

const REASON_OF: Readonly<Record<string, Reason>> = {
  closed: 'closed',
  works: 'works',
  misplaced: 'misplaced',
  other: 'other'
};

const reasonOf = (written: string): Reason => REASON_OF[written] ?? 'other';

const QUOTED = /^"(?<inner>.*)"$/u;

const unquoted = (cell: string): string => cell.replace(QUOTED, '$<inner>');

const sentBy = (world: Sends, delay: number): Parameters<typeof reportPlace>[0] => ({
  sendReport: (_id: string, report: Report): Observable<unknown> => {
    world.sends = (world.sends ?? 0) + 1;
    world.sent = report;
    world.reports = [...(world.reports ?? []), report];
    return timer(delay);
  },
  now: (): Date => NOW
});

const reported = (world: Sends, asks: readonly Ask[], delay = 0): Promise<Reporting> =>
  lastValueFrom(reportPlace(sentBy(world, delay))({ asked: of(...asks) }));

const resultOf = ({ status }: Reporting): 'sent' | 'refused' => (status === 'sent' ? 'sent' : 'refused');

const readReport = async (row: Row): Promise<Read> => {
  const ask: Ask = { id: PLACE, reason: reasonOf(row['reason'] ?? ''), text: unquoted(row['message'] ?? '') };
  return { expected: row['result'] ?? '', read: resultOf(await reported({}, [ask])) };
};

When(
  'the visitor reports the place with these messages',
  async function reportsWithMessages(this: ReportWorld, table: DataTable) {
    this.reads = await Promise.all(table.hashes().map(readReport));
  }
);

Then('each report reads as its result', function eachReportReads(this: ReportWorld) {
  assert.deepEqual(
    this.reads?.map(({ read }) => read),
    this.reads?.map(({ expected }) => expected)
  );
});

When(
  'the visitor reports the place closed with a message of {int} characters',
  async function reportsLongMessage(this: ReportWorld, length: number) {
    await reported(this, [{ id: PLACE, reason: 'closed', text: 'a'.repeat(length) }]);
  }
);

Then('the report keeps the first {int} characters', function theReportKeeps(this: ReportWorld, length: number) {
  assert.equal(this.sent?.text, 'a'.repeat(length));
});

When('the visitor sends a report twice while it is sent', async function sendsTwice(this: ReportWorld) {
  const ask: Ask = { id: PLACE, reason: 'closed', text: '' };
  await reported(this, [ask, ask], 10);
});

Then('the report is sent once', function sentOnce(this: ReportWorld) {
  assert.equal(this.sends, 1);
});

Given('the visitor reported the place on {string}', function reportedOn(this: ReportWorld, dateCreated: string) {
  this.reports = [...(this.reports ?? []), { reason: 'closed', text: '', dateCreated }];
});

const recalledAt = (world: ReportWorld, now: Date): Promise<string | undefined> =>
  firstValueFrom(
    recalledReport({ keptReports: () => of(world.reports ?? []), now: () => now })({
      places: of(PLACE),
      reporting: of<Reporting>({ status: 'idle' })
    })
  );

When('the visitor looks at the place these hours later', async function looksHoursLater(this: ReportWorld, table: DataTable) {
  this.reads = await Promise.all(
    table.hashes().map(async (row: Row) => ({
      expected: row['recalled'] ?? '',
      read: (await recalledAt(this, new Date(NOW.getTime() + Number(row['hours']) * HOUR_IN_MILLISECONDS))) ?? 'nothing'
    }))
  );
});

Then('each sheet recalls the report as written', function eachSheetRecalls(this: ReportWorld) {
  assert.deepEqual(
    this.reads?.map(({ read }) => read),
    this.reads?.map(({ expected }) => expected)
  );
});

When('the visitor opens the place on {string}', async function opensOn(this: ReportWorld, date: string) {
  this.recalled = await recalledAt(this, new Date(date));
});

Then('the sheet recalls the report of {string}', function recallsTheReportOf(this: ReportWorld, date: string) {
  assert.equal(this.recalled, date);
});

When('the visitor reports the open place', async function reportsTheOpenPlace(this: ReportWorld) {
  const ports = sentBy(this, 0);
  const reporting = reportPlace(ports)({ asked: of<Ask>({ id: PLACE, reason: 'closed', text: '' }) });
  this.recalled = await lastValueFrom(
    recalledReport({ keptReports: () => of(this.reports ?? []), now: ports.now })({ places: of(PLACE), reporting }).pipe(
      take(2)
    )
  );
});

Then('the sheet recalls the report at once', function recallsAtOnce(this: ReportWorld) {
  assert.equal(this.recalled, NOW.toISOString());
});
