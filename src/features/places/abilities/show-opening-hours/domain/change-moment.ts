type ClockTime = {
  readonly hour: number;
  readonly minute: number;
};

type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

type Moment =
  | { readonly day: 'today' | 'tonight' | 'tomorrow'; readonly at: ClockTime }
  | { readonly day: 'weekday'; readonly weekday: Weekday; readonly at: ClockTime }
  | { readonly day: 'date'; readonly date: { readonly day: number; readonly month: number } };

const WEEKDAYS: readonly Weekday[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const DAY = 86_400_000;

const NIGHT_ENDS = 6;

const WEEK = 7;

const clockTimeOf = (date: Date): ClockTime => ({ hour: date.getHours(), minute: date.getMinutes() });

const weekdayOf = (date: Date): Weekday =>
  WEEKDAYS.reduce<Weekday>((found, weekday, rank) => (rank + 1 === date.getDay() ? weekday : found), 'sunday');

const daysBetween = (from: Date, to: Date): number =>
  (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
  DAY;

const momentOf = (now: Date, at: Date): Moment => {
  const days = daysBetween(now, at);
  if (days === 0) {
    return { day: 'today', at: clockTimeOf(at) };
  }
  if (days === 1) {
    return { day: at.getHours() < NIGHT_ENDS ? 'tonight' : 'tomorrow', at: clockTimeOf(at) };
  }
  return days < WEEK
    ? { day: 'weekday', weekday: weekdayOf(at), at: clockTimeOf(at) }
    : { day: 'date', date: { day: at.getDate(), month: at.getMonth() + 1 } };
};

const momentOnDayAhead = (then: Date, at: Date): Moment =>
  daysBetween(then, at) === 0
    ? { day: 'today', at: clockTimeOf(at) }
    : { day: 'weekday', weekday: weekdayOf(at), at: clockTimeOf(at) };

export { type ClockTime, clockTimeOf, type Moment, momentOf, momentOnDayAhead, WEEKDAYS, type Weekday, weekdayOf };
