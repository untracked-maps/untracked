import OpeningHours from 'opening_hours';
import { DAYS_IN_WEEK, type Day, EMPTY_WEEK, type Time, type Week } from './opening-week';

type ReadWeek = {
  readonly week: Week;
  readonly holidays: boolean;
  readonly readable: boolean;
};

type Interval = readonly [from: Date, to: Date, unknown: boolean, comment: string | undefined];

const ALL_WEEK = '24/7';

const MONDAY = new Date('2026-01-05T00:00');

const COUNTRY_CODE = 'country_code';

const ANYWHERE = { lat: 0, lon: 0 };

const PUBLIC_HOLIDAYS = /\bPH\b/u;

const UNREADABLE: ReadWeek = { week: EMPTY_WEEK, holidays: false, readable: false };

const dayAfter = (day: Date, days: number): Date => new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);

const ALL_DAY: Day = [{ from: { hour: 0, minute: 0 }, to: { hour: 24, minute: 0 } }];

const openingOf = (date: Date): Time => ({ hour: date.getHours(), minute: date.getMinutes() });

const closingOf = (date: Date): Time =>
  date.getHours() === 0 && date.getMinutes() === 0 ? { hour: 24, minute: 0 } : openingOf(date);

const dayOf = (intervals: readonly Interval[], start: Date): Day => {
  const end = dayAfter(start, 1);
  const known = intervals.filter(([, , unknown]) => !unknown);
  return known.some(([from, to]) => from <= start && to >= end)
    ? ALL_DAY
    : known
        .filter(([from]) => from >= start && from < end)
        .slice(0, 2)
        .map(([from, to]) => ({ from: openingOf(from), to: closingOf(to) }));
};

const attempted = (value: string, country: string | undefined): OpeningHours | undefined => {
  try {
    return new OpeningHours(
      value,
      country === undefined ? undefined : { ...ANYWHERE, address: { [COUNTRY_CODE]: country.toLowerCase(), state: country } }
    );
  } catch {
    return undefined;
  }
};

const readWeek = (value: string | undefined, country?: string): ReadWeek => {
  if (value === undefined) {
    return { ...UNREADABLE, readable: true };
  }
  const read = attempted(value, country);
  if (read === undefined) {
    return UNREADABLE;
  }
  const intervals: readonly Interval[] = read.getOpenIntervals(MONDAY, dayAfter(MONDAY, DAYS_IN_WEEK));
  const days = Array.from({ length: DAYS_IN_WEEK }, (_, rank) => dayOf(intervals, dayAfter(MONDAY, rank)));
  return { week: { days, allDay: value.trim() === ALL_WEEK }, holidays: PUBLIC_HOLIDAYS.test(value), readable: true };
};

export { readWeek };
