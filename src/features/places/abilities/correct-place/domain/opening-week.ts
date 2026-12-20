type Time = {
  readonly hour?: number;
  readonly minute: number;
};

type Span = {
  readonly from: Time;
  readonly to: Time;
};

type Day = readonly Span[];

type Week = {
  readonly days: readonly Day[];
  readonly allDay: boolean;
};

type End = keyof Span;

type Part = keyof Time;

const DAYS_IN_WEEK = 7;

const LAST_HOUR = 24;

const FRIDAY = 4;

const CLOSED: Day = [];

const UNSET_TIME: Time = { minute: 0 };

const UNSET_SPAN: Span = { from: UNSET_TIME, to: UNSET_TIME };

const UNSET: Day = [UNSET_SPAN];

const EMPTY_WEEK: Week = { days: Array.from({ length: DAYS_IN_WEEK }, () => CLOSED), allDay: false };

const isOpen = (day: Day | undefined): day is Day => day !== undefined && day.length > 0;

const dayAt = (week: Week, rank: number): Day => week.days[rank] ?? CLOSED;

const withDay = (week: Week, rank: number, day: Day): Week => ({
  ...week,
  days: week.days.map((kept, at) => (at === rank ? day : kept))
});

const nearestOpen = (days: readonly Day[], rank: number): Day =>
  days.slice(0, rank).findLast(isOpen) ?? days.find(isOpen) ?? UNSET;

const openedOrClosed = (week: Week, rank: number): Week =>
  withDay(week, rank, isOpen(week.days[rank]) ? CLOSED : nearestOpen(week.days, rank));

const withBreak = (week: Week, rank: number): Week => {
  const day = dayAt(week, rank);
  return day.length === 1 ? withDay(week, rank, [...day, UNSET_SPAN]) : week;
};

const withoutBreak = (week: Week, rank: number): Week => withDay(week, rank, dayAt(week, rank).slice(0, 1));

const timeWith = (time: Time, part: Part, value: number): Time => {
  const hour = part === 'hour' ? value : time.hour;
  const minute = part === 'minute' ? value : time.minute;
  if (hour === undefined) {
    return { minute };
  }
  return hour === LAST_HOUR ? { hour, minute: 0 } : { hour, minute };
};

type Chosen = {
  readonly rank: number;
  readonly span: number;
  readonly end: End;
  readonly part: Part;
};

const spanWith = (span: Span, end: End, time: Time): Span =>
  end === 'from' ? { from: time, to: span.to } : { from: span.from, to: time };

const withTime = (week: Week, { rank, span, end, part }: Chosen, value: number): Week =>
  withDay(
    week,
    rank,
    dayAt(week, rank).map((kept, at) => (at === span ? spanWith(kept, end, timeWith(kept[end], part, value)) : kept))
  );

const mondayCopied = (week: Week): Week => {
  const monday = dayAt(week, 0);
  return { ...week, days: week.days.map((day, at) => (at <= FRIDAY ? monday : day)) };
};

const firstOpenCopied = (week: Week): Week => {
  const first = week.days.find(isOpen) ?? CLOSED;
  return { ...week, days: week.days.map((day) => (isOpen(day) ? first : day)) };
};

const allDayToggled = (week: Week): Week => ({ ...week, allDay: !week.allDay });

export {
  allDayToggled,
  DAYS_IN_WEEK,
  type Day,
  EMPTY_WEEK,
  type End,
  firstOpenCopied,
  isOpen,
  LAST_HOUR,
  mondayCopied,
  openedOrClosed,
  type Part,
  type Span,
  type Time,
  type Week,
  withBreak,
  withoutBreak,
  withTime
};
