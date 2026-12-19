import { defer, type Observable, of } from 'rxjs';
import {
  type KeptReports,
  MESSAGE_LENGTH,
  REASONS,
  type Reason,
  type Report,
  recentReports,
  type SendReport
} from '../../domain/report-place';

type DeviceStorage = Pick<Storage, 'getItem' | 'setItem'>;

type DeviceReports = {
  readonly sendReport: SendReport;
  readonly keptReports: KeptReports;
};

type DeviceReportsPorts = {
  readonly local: DeviceStorage;
  readonly now: () => Date;
};

type Fields = Readonly<Partial<Record<string, unknown>>>;

type Kept = Readonly<Record<string, readonly Report[]>>;

const REPORTS_KEY = 'untracked-reports';

const storedIn = (local: DeviceStorage): unknown => {
  try {
    return JSON.parse(String(local.getItem(REPORTS_KEY)));
  } catch {
    return {};
  }
};

const fieldsOf = (value: unknown): Fields => Object.fromEntries(Object.entries(new Object(value)));

const reasonOf = (value: unknown): Reason | undefined => REASONS.find((reason) => reason === value);

const reportOf = (value: unknown): readonly Report[] => {
  const { reason, text, dateCreated } = fieldsOf(value);
  const checked = reasonOf(reason);
  return checked !== undefined &&
    typeof text === 'string' &&
    Array.from(text).length <= MESSAGE_LENGTH &&
    typeof dateCreated === 'string' &&
    !Number.isNaN(Date.parse(dateCreated))
    ? [{ reason: checked, text, dateCreated }]
    : [];
};

const reportsOf = (value: unknown): readonly Report[] => (Array.isArray(value) ? value.flatMap(reportOf) : []);

const keptOf = (value: unknown, now: Date): Kept =>
  Object.fromEntries(
    Object.entries(fieldsOf(value))
      .map(([id, reports]) => [id, recentReports(reportsOf(reports), now)] as const)
      .filter(([, reports]) => reports.length > 0)
  );

const deviceReports = ({ local, now }: DeviceReportsPorts): DeviceReports => {
  const kept = (): Kept => keptOf(storedIn(local), now());
  return {
    sendReport: (id, report): Observable<unknown> =>
      defer(() => {
        const reports = kept();
        local.setItem(REPORTS_KEY, JSON.stringify({ ...reports, [id]: [...(reports[id] ?? []), report] }));
        return of(id);
      }),
    keptReports: (id) => defer(() => of(kept()[id] ?? []))
  };
};

export { deviceReports };
