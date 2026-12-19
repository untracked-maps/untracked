import {
  catchError,
  concat,
  defer,
  exhaustMap,
  filter,
  map,
  merge,
  type Observable,
  of,
  startWith,
  switchMap,
  take
} from 'rxjs';

const REASONS = ['closed', 'works', 'misplaced', 'other'] as const;

type Reason = (typeof REASONS)[number];

type Report = {
  readonly reason: Reason;
  readonly text: string;
  readonly dateCreated: string;
};

type Ask = {
  readonly id: string;
  readonly reason: Reason;
  readonly text: string;
};

type Reporting =
  | { readonly status: 'idle' | 'sending' | 'empty' | 'failed' }
  | { readonly status: 'sent'; readonly id: string; readonly report: Report };

type SendReport = (id: string, report: Report) => Observable<unknown>;

type KeptReports = (id: string) => Observable<readonly Report[]>;

type ReportPlacePorts = {
  readonly sendReport: SendReport;
  readonly now: () => Date;
};

type RecalledPorts = {
  readonly keptReports: KeptReports;
  readonly now: () => Date;
};

type ReportPlaceInputs = {
  readonly asked: Observable<Ask>;
};

type RecalledInputs = {
  readonly places: Observable<string | undefined>;
  readonly reporting: Observable<Reporting>;
};

const MESSAGE_LENGTH = 1000;

const RECALLED_FOR_DAYS = 30;

const DAY_IN_MILLISECONDS = 86_400_000;

const IDLE: Reporting = { status: 'idle' };

const SENDING: Reporting = { status: 'sending' };

const EMPTY_MESSAGE: Reporting = { status: 'empty' };

const FAILED: Reporting = { status: 'failed' };

const messageOf = (text: string): string => Array.from(text.trim()).slice(0, MESSAGE_LENGTH).join('');

const isRefused = ({ reason, text }: Ask): boolean => reason === 'other' && messageOf(text) === '';

const isRecent =
  (now: Date) =>
  ({ dateCreated }: Report): boolean =>
    now.getTime() - Date.parse(dateCreated) < RECALLED_FOR_DAYS * DAY_IN_MILLISECONDS;

const recentReports = (reports: readonly Report[], now: Date): readonly Report[] => reports.filter(isRecent(now));

const recalledOf = (reports: readonly Report[], now: Date): string | undefined =>
  recentReports(reports, now)
    .map(({ dateCreated }) => dateCreated)
    .toSorted()
    .at(-1);

const sentWith =
  ({ sendReport, now }: ReportPlacePorts) =>
  ({ id, reason, text }: Ask): Observable<Reporting> =>
    concat(
      of(SENDING),
      defer(() => {
        const report: Report = { reason, text: messageOf(text), dateCreated: now().toISOString() };
        return sendReport(id, report).pipe(
          take(1),
          map((): Reporting => ({ status: 'sent', id, report })),
          catchError(() => of(FAILED))
        );
      })
    );

const reportPlace =
  (ports: ReportPlacePorts) =>
  ({ asked }: ReportPlaceInputs): Observable<Reporting> =>
    asked.pipe(
      exhaustMap((ask) => (isRefused(ask) ? of(EMPTY_MESSAGE) : sentWith(ports)(ask))),
      startWith(IDLE)
    );

const isSentTo =
  (id: string) =>
  (reporting: Reporting): boolean =>
    reporting.status === 'sent' && reporting.id === id;

const recalledReport =
  ({ keptReports, now }: RecalledPorts) =>
  ({ places, reporting }: RecalledInputs): Observable<string | undefined> =>
    places.pipe(
      switchMap((id) =>
        id === undefined
          ? of(undefined)
          : merge(of(id), reporting.pipe(filter(isSentTo(id)))).pipe(
              switchMap(() =>
                keptReports(id).pipe(
                  take(1),
                  catchError(() => of([]))
                )
              ),
              map((reports) => recalledOf(reports, now()))
            )
      )
    );

export {
  type Ask,
  type KeptReports,
  MESSAGE_LENGTH,
  REASONS,
  type Reason,
  type Report,
  type Reporting,
  type ReportPlacePorts,
  recalledReport,
  recentReports,
  reportPlace,
  type SendReport
};
