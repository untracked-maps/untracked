import { combineLatest, distinctUntilChanged, from, map, type Observable, startWith, switchMap } from 'rxjs';
import { m } from '#i18n/messages';
import { whenOnline } from '#libraries/network/when-online';
import type { Week } from '../../domain/opening-week';
import type { ParseHours } from '../../domain/read-week';
import type { Lines } from '../../domain/typed-lines';
import { type Group, previewOf, type Range } from '../../domain/written-week';

const HOUR = 60;

const SHORT_DAYS: readonly (() => string)[] = [
  m.hours_editor_monday,
  m.hours_editor_tuesday,
  m.hours_editor_wednesday,
  m.hours_editor_thursday,
  m.hours_editor_friday,
  m.hours_editor_saturday,
  m.hours_editor_sunday
];

const DAY_NAMES: readonly (() => string)[] = [
  m.place_sheet_hours_monday,
  m.place_sheet_hours_tuesday,
  m.place_sheet_hours_wednesday,
  m.place_sheet_hours_thursday,
  m.place_sheet_hours_friday,
  m.place_sheet_hours_saturday,
  m.place_sheet_hours_sunday
];

const shortDayOf = (rank: number): string => SHORT_DAYS[rank]?.() ?? '';

const dayNameOf = (rank: number): string => DAY_NAMES[rank]?.() ?? '';

const clockOf = (minutes: number | undefined): string => {
  if (minutes === undefined) {
    return m.hours_editor_unset();
  }
  const hour = String(Math.floor(minutes / HOUR));
  const minute = minutes % HOUR;
  return minute === 0
    ? m.place_sheet_hours_at_hour({ heure: hour })
    : m.place_sheet_hours_at_minute({ heure: hour, minute: String(minute).padStart(2, '0') });
};

const rangeOf = ({ from: opens, to: closes }: Range): string =>
  m.hours_editor_range({ ouverture: clockOf(opens), fermeture: clockOf(closes) });

const daysOf = ({ first, last }: Group): string =>
  first === last ? shortDayOf(first) : m.hours_editor_days({ premier: shortDayOf(first), dernier: shortDayOf(last) });

const groupOf = (group: Group): string => {
  const [first, second] = group.ranges;
  if (first === undefined) {
    return m.hours_editor_closed_day({ jours: daysOf(group) });
  }
  const ranges = second === undefined ? rangeOf(first) : m.hours_editor_and({ une: rangeOf(first), autre: rangeOf(second) });
  return m.hours_editor_group({ jours: daysOf(group), plages: ranges });
};

const previewTextOf = (week: Week): string =>
  week.allDay ? m.hours_editor_all_week() : previewOf(week).map(groupOf).join(' · ');

type LoadParser = () => Promise<{ readonly readableHours: ParseHours }>;

const hoursTextOf = async (
  loadParser: LoadParser,
  value: string | undefined,
  country: string | undefined
): Promise<string | undefined> => {
  if (value === undefined) {
    return undefined;
  }
  const [{ readWeek }, { readableHours }] = await Promise.all([
    whenOnline(() => import('../../domain/read-week')),
    loadParser()
  ]);
  const { week, readable } = readWeek(readableHours)(value, country);
  return readable ? previewTextOf(week) : m.hours_editor_unreadable();
};

type HoursShown = {
  readonly base?: string | undefined;
  readonly draft?: string | undefined;
};

const hoursShownOf = (
  loadParser: LoadParser,
  base: string | undefined,
  drafts: Observable<Lines>,
  country: string | undefined
): Observable<HoursShown> =>
  combineLatest([
    from(hoursTextOf(loadParser, base, country)),
    drafts.pipe(
      map(({ openingHours }) => openingHours),
      distinctUntilChanged(),
      switchMap((draft) => from(hoursTextOf(loadParser, draft, country)))
    )
  ]).pipe(
    map(([shownBase, shownDraft]) => ({ base: shownBase, draft: shownDraft })),
    startWith({})
  );

export { dayNameOf, hoursShownOf, type LoadParser, previewTextOf, shortDayOf };
