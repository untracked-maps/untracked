import { m } from '#i18n/messages';
import type { Filters } from '../../domain/filtered-places';
import type { TableFilter } from '../../domain/list-filters';
import type { WallClock, When } from '../../domain/moments';

type ApartButton = {
  readonly label: string;
  readonly note: string;
};

const MINUTES_AN_HOUR = 60;

const EVENING_STARTS = 1080;

const DAYS_A_WEEK = 7;

const NAMES: Readonly<Record<TableFilter, () => string>> = {
  terrace: m.search_by_type_filter_terrace,
  vegetarian: m.search_by_type_filter_vegetarian,
  takeaway: m.search_by_type_filter_takeaway,
  wheelchair: m.search_by_type_filter_wheelchair
};

const CRITERIA: Readonly<Record<TableFilter, () => string>> = {
  terrace: m.search_by_type_criterion_terrace,
  vegetarian: m.search_by_type_criterion_vegetarian,
  takeaway: m.search_by_type_criterion_takeaway,
  wheelchair: m.search_by_type_criterion_wheelchair
};

const APART: Readonly<Record<TableFilter, () => string>> = {
  terrace: m.search_by_type_apart_terrace,
  vegetarian: m.search_by_type_apart_vegetarian,
  takeaway: m.search_by_type_apart_takeaway,
  wheelchair: m.search_by_type_apart_wheelchair
};

const DAYS: readonly (() => string)[] = [
  m.search_by_type_day_0,
  m.search_by_type_day_1,
  m.search_by_type_day_2,
  m.search_by_type_day_3,
  m.search_by_type_day_4,
  m.search_by_type_day_5,
  m.search_by_type_day_6
];

const capitalised = (text: string): string => text.charAt(0).toLocaleUpperCase() + text.slice(1);

const filterNameOf = (filter: TableFilter): string => NAMES[filter]();

const hourOf = (minutes: number): string => {
  const heure = Math.floor(minutes / MINUTES_AN_HOUR);
  const minute = minutes % MINUTES_AN_HOUR;
  return minute === 0
    ? m.search_by_type_hour_at({ heure })
    : m.search_by_type_hour_at_minute({ heure, minute: String(minute).padStart(2, '0') });
};

const weekdayOf = (clock: WallClock, daysAhead: number): string => {
  const rank = (clock.weekday + daysAhead) % DAYS_A_WEEK;
  return DAYS.slice(rank, rank + 1)
    .map((day) => day())
    .join();
};

const dayChoiceOf = (clock: WallClock, day: number): string => {
  if (day === 0) {
    return m.search_by_type_today();
  }
  return day === 1 ? m.search_by_type_tomorrow() : capitalised(weekdayOf(clock, day));
};

const momentLabelOf = (when: When | undefined, clock: WallClock): string => {
  if (when === undefined || when.kind === 'now') {
    return m.search_by_type_open_at();
  }
  if (when.kind === 'day') {
    return dayChoiceOf(clock, when.daysAhead);
  }
  const heure = hourOf(when.minutes);
  if (when.daysAhead === 0) {
    return when.minutes >= EVENING_STARTS
      ? m.search_by_type_moment_tonight({ heure })
      : m.search_by_type_moment_today({ heure });
  }
  return when.daysAhead === 1
    ? m.search_by_type_moment_tomorrow({ heure })
    : m.search_by_type_moment_day({ jour: capitalised(weekdayOf(clock, when.daysAhead)), heure });
};

const dayTextOf = (clock: WallClock, daysAhead: number): string => {
  if (daysAhead === 0) {
    return m.search_by_type_when_today_all();
  }
  return daysAhead === 1
    ? m.search_by_type_when_tomorrow_all()
    : m.search_by_type_when_on_day({ jour: weekdayOf(clock, daysAhead) });
};

const whenTextOf = (when: When, clock: WallClock): string => {
  if (when.kind === 'now') {
    return m.search_by_type_when_now();
  }
  if (when.kind === 'day') {
    return dayTextOf(clock, when.daysAhead);
  }
  const heure = hourOf(when.minutes);
  if (when.daysAhead === 0) {
    return when.minutes >= EVENING_STARTS ? m.search_by_type_when_tonight({ heure }) : m.search_by_type_when_today({ heure });
  }
  return when.daysAhead === 1
    ? m.search_by_type_when_tomorrow({ heure })
    : m.search_by_type_when_day({ jour: weekdayOf(clock, when.daysAhead), heure });
};

const matchingOf = ({ active, when, matching }: Filters, clock: WallClock): string => {
  const filtres = [
    ...active.map((filter) => CRITERIA[filter]()),
    ...(when === undefined ? [] : [m.search_by_type_criterion_open({ quand: whenTextOf(when, clock) })])
  ].join(', ');
  return matching > 1
    ? m.search_by_type_matching_many({ count: matching, filtres })
    : m.search_by_type_matching_one({ count: matching, filtres });
};

const openCountOf = (when: When, matching: number, clock: WallClock): string => {
  const quand = whenTextOf(when, clock);
  if (matching === 0) {
    return m.search_by_type_none_open({ quand });
  }
  return matching === 1 ? m.search_by_type_open_one({ quand }) : m.search_by_type_open_many({ count: matching, quand });
};

const filteredLineOf = (filters: Filters, clock: WallClock): string | undefined => {
  if (filters.active.length > 0) {
    return matchingOf(filters, clock);
  }
  return filters.when === undefined ? undefined : openCountOf(filters.when, filters.matching, clock);
};

const apartNoteOf = ({ active, when }: Filters): string => {
  const [only, ...others] = active;
  if (only === undefined) {
    return m.search_by_type_apart_hours();
  }
  return others.length === 0 && when === undefined ? APART[only]() : m.search_by_type_apart_mixed();
};

const singleApartLabelOf = (shown: boolean, hoursOnly: boolean): (() => string) => {
  if (shown) {
    return hoursOnly ? m.search_by_type_hide_unknown_hours_one : m.search_by_type_hide_unknown_one;
  }
  return hoursOnly ? m.search_by_type_show_unknown_hours_one : m.search_by_type_show_unknown_one;
};

const apartLabelOf = (shown: boolean, hoursOnly: boolean): ((inputs: { readonly count: number }) => string) => {
  if (shown) {
    return hoursOnly ? m.search_by_type_hide_unknown_hours : m.search_by_type_hide_unknown;
  }
  return hoursOnly ? m.search_by_type_show_unknown_hours : m.search_by_type_show_unknown;
};

const apartButtonOf = (filters: Filters): ApartButton | undefined => {
  const { apartCount: count, apartShown, active } = filters;
  const labelOf = count === 1 ? singleApartLabelOf : apartLabelOf;
  return count === 0 ? undefined : { label: labelOf(apartShown, active.length === 0)({ count }), note: apartNoteOf(filters) };
};

export { apartButtonOf, CRITERIA, capitalised, dayChoiceOf, filteredLineOf, filterNameOf, hourOf, momentLabelOf, whenTextOf };
