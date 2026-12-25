import { type Day, isOpen, type Span, type Time, type Week } from './opening-week';
import { type Checked, checked, refused } from './typed-lines';

type Range = {
  readonly from?: number;
  readonly to?: number;
};

type Group = {
  readonly first: number;
  readonly last: number;
  readonly ranges: readonly Range[];
};

const HOUR = 60;

const MIDNIGHT = 1440;

const ALL_WEEK = '24/7';

const OSM_DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

const minutesOf = (time: Time, closing: boolean): number | undefined => {
  if (time.hour === undefined) {
    return undefined;
  }
  const minutes = time.hour * HOUR + time.minute;
  return closing && minutes === 0 ? MIDNIGHT : minutes;
};

const rangeOf = ({ from, to }: Span): Range => {
  const opens = minutesOf(from, false);
  const closes = minutesOf(to, true);
  return { ...(opens === undefined ? {} : { from: opens }), ...(closes === undefined ? {} : { to: closes }) };
};

const isComplete = ({ from, to }: Range): boolean => from !== undefined && to !== undefined && from !== to;

const endOf = (from: number, to: number): number => (to < from ? to + MIDNIGHT : to);

const overlaps = ([first, second]: readonly Range[]): boolean =>
  first?.from !== undefined &&
  first.to !== undefined &&
  second?.from !== undefined &&
  second.to !== undefined &&
  first.from < endOf(second.from, second.to) &&
  second.from < endOf(first.from, first.to);

const runsInto =
  ({ from = 0, to = 0 }: Range) =>
  ({ from: opens = 0 }: Range): boolean =>
    endOf(from, to) > MIDNIGHT + opens;

const daysOverlap = (days: readonly (readonly Range[])[]): boolean =>
  days.some((day, rank) =>
    days.some((next, at) => at === (rank + 1) % days.length && day.some((range) => next.some(runsInto(range))))
  );

const groupsOf = (days: readonly Day[]): readonly Group[] => {
  const ranges = days.map((day) => day.map(rangeOf));
  const keys = ranges.map((day) => JSON.stringify(day));
  const starts = ranges.flatMap((day, rank) => (keys[rank - 1] === keys[rank] ? [] : [{ first: rank, ranges: day }]));
  return starts.map(({ first, ranges: day }, at) => ({
    first,
    last: (starts[at + 1]?.first ?? ranges.length) - 1,
    ranges: day
  }));
};

const twoDigits = (value: number): string => String(value).padStart(2, '0');

const clockOf = (minutes: number): string => `${twoDigits(Math.floor(minutes / HOUR))}:${twoDigits(minutes % HOUR)}`;

const daysOf = ({ first, last }: Group): string => {
  const separator = last - first === 1 ? ',' : '-';
  return first === last ? `${OSM_DAYS[first]}` : `${OSM_DAYS[first]}${separator}${OSM_DAYS[last]}`;
};

const writtenRange = ({ from = 0, to = 0 }: Range): string => `${clockOf(from)}-${clockOf(to)}`;

const ruleOf = (group: Group): string => `${daysOf(group)} ${group.ranges.map(writtenRange).join(',')}`;

const endsAfterMidnight = ({ from = 0, to = 0 }: Range): boolean => endOf(from, to) > MIDNIGHT;

const followsNight = (previous: Group | undefined): boolean => previous?.ranges.some(endsAfterMidnight) === true;

const writtenWeek = (week: Week): string =>
  groupsOf(week.days)
    .map((group, at, groups) => ({ group, separator: followsNight(groups[at - 1]) ? ', ' : '; ' }))
    .filter(({ group }) => group.ranges.length > 0)
    .reduce((written, { group, separator }) => `${written}${written === '' ? '' : separator}${ruleOf(group)}`, '');

const checkedWeek = (week: Week): Checked<string> => {
  if (week.allDay) {
    return checked(ALL_WEEK);
  }
  if (!week.days.some(isOpen)) {
    return refused('closed week');
  }
  const ranges = week.days.map((day) => day.map(rangeOf));
  if (ranges.some(overlaps)) {
    return refused('overlap');
  }
  if (!ranges.flat().every(isComplete)) {
    return refused('incomplete');
  }
  return daysOverlap(ranges) ? refused('overlap of days') : checked(writtenWeek(week));
};

const previewOf = (week: Week): readonly Group[] => groupsOf(week.days);

export { checkedWeek, type Group, previewOf, type Range, writtenWeek };
