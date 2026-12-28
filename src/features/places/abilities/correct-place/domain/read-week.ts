import OpeningHours from 'opening_hours';
import { DAYS_IN_WEEK, type Day, EMPTY_WEEK, type Time, type Week } from './opening-week';
import { writtenWeek } from './written-week';

type ReadWeek = {
  readonly week: Week;
  readonly holidays: boolean;
  readonly simplified: boolean;
  readonly readable: boolean;
};

type ParseHours = (value: string, country: string | undefined) => OpeningHours | undefined;

type Interval = readonly [from: Date, to: Date, unknown: boolean, comment: string | undefined];

const ALL_WEEK = '24/7';

const MONDAY = new Date('2026-01-05T00:00');

const DAY_IN_MILLISECONDS = 86_400_000;

const COUNTRY_CODE = 'country_code';

const ANYWHERE = { lat: 0, lon: 0 };

const PUBLIC_HOLIDAYS = /\bPH\b/u;

const SUN = /sunrise|sunset|dawn|dusk/u;

const UNREADABLE: ReadWeek = { week: EMPTY_WEEK, holidays: false, simplified: false, readable: false };

const dayAfter = (day: Date, days: number): Date => new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);

const openingOf = (date: Date): Time => ({ hour: date.getHours(), minute: date.getMinutes() });

const closingOf = (date: Date): Time =>
  date.getHours() === 0 && date.getMinutes() === 0 ? { hour: 24, minute: 0 } : openingOf(date);

const lasts = ([from, to]: Interval): number => to.getTime() - from.getTime();

const cutAtMidnights = (interval: Interval, start: Date, end: Date): Interval => {
  const [from, to, unknown, comment] = interval;
  return lasts(interval) < DAY_IN_MILLISECONDS
    ? interval
    : [new Date(Math.max(from.getTime(), start.getTime())), new Date(Math.min(to.getTime(), end.getTime())), unknown, comment];
};

const dayOf = (intervals: readonly Interval[], start: Date): Day => {
  const end = dayAfter(start, 1);
  return intervals
    .filter(([, , unknown]) => !unknown)
    .map((interval) => cutAtMidnights(interval, start, end))
    .filter((interval) => interval[0] >= start && interval[0] < end && lasts(interval) > 0)
    .slice(0, 2)
    .map(([from, to]) => ({ from: openingOf(from), to: closingOf(to) }));
};

const parsedHours = (value: string, country: string | undefined): OpeningHours =>
  new OpeningHours(
    value,
    country === undefined ? undefined : { ...ANYWHERE, address: { [COUNTRY_CODE]: country.toLowerCase(), state: country } }
  );

const intervalsOf = (read: OpeningHours | undefined): readonly Interval[] =>
  read?.getOpenIntervals(dayAfter(MONDAY, -1), dayAfter(MONDAY, DAYS_IN_WEEK + 1)) ?? [];

const isTheSameEveryWeek = (parse: ParseHours, value: string, country: string | undefined): boolean =>
  !SUN.test(value) && parse(value.replaceAll('PH', 'Mo'), country)?.isWeekStable() === true;

const isWrittenWhole = (parse: ParseHours, intervals: readonly Interval[], week: Week): boolean =>
  JSON.stringify(intervals) === JSON.stringify(intervalsOf(parse(writtenWeek(week), undefined)));

const readWeek =
  (parse: ParseHours) =>
  (value: string | undefined, country?: string): ReadWeek => {
    if (value === undefined) {
      return { ...UNREADABLE, readable: true };
    }
    const read = parse(value, country);
    if (read === undefined) {
      return UNREADABLE;
    }
    const intervals = intervalsOf(read);
    const days = Array.from({ length: DAYS_IN_WEEK }, (_, rank) => dayOf(intervals, dayAfter(MONDAY, rank)));
    const week = { days, allDay: value.trim() === ALL_WEEK };
    return {
      week,
      holidays: PUBLIC_HOLIDAYS.test(value),
      simplified: !(isTheSameEveryWeek(parse, value, country) && isWrittenWhole(parse, intervals, week)),
      readable: true
    };
  };

export { type ParseHours, parsedHours, readWeek };
