import { type DataTable, When, type World } from '@cucumber/cucumber';
import { confirmedWeek } from './domain/confirmed-week';
import {
  allDayToggled,
  type Day,
  EMPTY_WEEK,
  firstOpenCopied,
  mondayCopied,
  openedOrClosed,
  type Time,
  type Week
} from './domain/opening-week';
import { readWeek } from './domain/read-week';
import type { Checked } from './domain/typed-lines';
import { checkedWeek } from './domain/written-week';
import { readableHours } from './implementation/library/readable-hours';

type Read = { readonly kept: string; readonly read: string };

type HoursWorld = World & { reads?: readonly Read[] };

type Row = Readonly<Partial<Record<string, string>>>;

const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const TOOLS: Readonly<Record<string, (week: Week) => Week>> = {
  'monday to friday': mondayCopied,
  'first open day': firstOpenCopied,
  'all day': allDayToggled,
  'all day twice': (week) => allDayToggled(allDayToggled(week))
};

const valueIn = (text: string | undefined): string | undefined => (text === undefined || text === '' ? undefined : text);

const weekOf = (text: string | undefined): Week => readWeek(readableHours)(valueIn(text), 'FR').week;

const keptAs = (checked: Checked<string>): string =>
  checked.status === 'checked' ? checked.value : `refused as ${checked.why}`;

const keptOf = (week: Week): string => keptAs(checkedWeek(week));

const readOf = (text: string | undefined): string => {
  const value = valueIn(text);
  const { week, holidays, simplified, readable } = readWeek(readableHours)(value, 'FR');
  if (!readable) {
    return 'unreadable';
  }
  return value === undefined
    ? 'nothing'
    : `${keptOf(week)}${holidays ? ' without holidays' : ''}${simplified ? ' without details' : ''}`;
};

const timeOf = (text: string): Time => {
  const [hour = '?', minute = '0'] = text.split(':');
  return hour === '?' ? { minute: 0 } : { hour: Number(hour), minute: Number(minute) };
};

const dayOf = (text: string): Day =>
  text.split(', ').map((range) => {
    const [from = '?', to = '?'] = range.split('-');
    return { from: timeOf(from), to: timeOf(to) };
  });

const typedDays = (text: string | undefined): ReadonlyMap<number, Day> =>
  new Map(
    (text ?? '')
      .split('; ')
      .filter((part) => part !== '')
      .map((part) => {
        const [weekday = '', ...ranges] = part.split(' ');
        return [WEEKDAYS.indexOf(weekday), dayOf(ranges.join(' '))] as const;
      })
  );

const typedWeek = (text: string | undefined): Week => {
  const typed = typedDays(text);
  return { ...EMPTY_WEEK, days: EMPTY_WEEK.days.map((day, rank) => typed.get(rank) ?? day) };
};

const readsOf = (table: DataTable, read: (row: Row) => string): readonly Read[] =>
  table.hashes().map((row: Row) => ({ kept: row['kept'] ?? '', read: read(row) }));

When(
  'the visitor opens the opening hours of these places',
  function theVisitorOpensTheHours(this: HoursWorld, table: DataTable) {
    this.reads = readsOf(table, (row) => readOf(row['opening hours']));
  }
);

When('the visitor touches these days', function theVisitorTouchesTheseDays(this: HoursWorld, table: DataTable) {
  this.reads = readsOf(table, (row) =>
    keptOf(openedOrClosed(weekOf(row['opening hours']), WEEKDAYS.indexOf(row['day'] ?? '')))
  );
});

When(
  'the visitor confirms the opening hours of these places after these changes',
  function theVisitorConfirmsTheHours(this: HoursWorld, table: DataTable) {
    this.reads = readsOf(table, (row) => {
      const hours = row['opening hours'];
      const touched = (valueIn(row['touched'])?.split(', ') ?? []).map((day) => WEEKDAYS.indexOf(day));
      return keptAs(confirmedWeek(readableHours)(touched.reduce(openedOrClosed, weekOf(hours)), [hours], 'FR'));
    });
  }
);

When('the visitor uses these tools', function theVisitorUsesTheseTools(this: HoursWorld, table: DataTable) {
  this.reads = readsOf(table, (row) => {
    const tool = TOOLS[row['tool'] ?? ''] ?? ((week: Week): Week => week);
    return keptOf(tool(weekOf(row['opening hours'])));
  });
});

When('the visitor types these opening hours', function theVisitorTypesTheseHours(this: HoursWorld, table: DataTable) {
  this.reads = readsOf(table, (row) => keptOf(typedWeek(row['typed'])));
});
