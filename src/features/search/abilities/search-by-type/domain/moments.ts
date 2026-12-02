type WallClock = {
  readonly weekday: number;
  readonly minutes: number;
};

type At = {
  readonly daysAhead: number;
  readonly minutes: number;
};

type Later = Pick<At, 'daysAhead'> & Partial<Pick<At, 'minutes'>>;

type When = { readonly kind: 'now' } | ({ readonly kind: 'at' } & At) | { readonly kind: 'day'; readonly daysAhead: number };

type TypedMoment = {
  readonly now?: true;
  readonly ahead?: number;
  readonly weekday?: number;
  readonly minutes?: number;
  readonly evening?: true;
};

type DayAndHour = {
  readonly day: number;
  readonly minutes?: number;
};

type MomentChoice = 'now' | 'noon' | 'tonight' | 'tomorrow-night' | DayAndHour;

const NOON = 750;

const EVENING = 1200;

const NIGHT_ENDS = 360;

const LATEST_NIGHT_HOUR = 210;

const HALF_HOUR = 30;

const MINUTES_A_DAY = 1440;

const DAYS_OFFERED = 7;

const NOW: When = { kind: 'now' };

const at = (daysAhead: number, minutes: number): When => ({ kind: 'at', daysAhead, minutes });

const PASSED_LONG_AGO = 180;

const DAYS_A_WEEK = 7;

const dayOf = ({ ahead, weekday }: TypedMoment, clock: WallClock): number | undefined =>
  weekday === undefined ? ahead : (weekday - clock.weekday + DAYS_A_WEEK) % DAYS_A_WEEK;

const hourTodayOf = (minutes: number, evening: boolean, clock: WallClock): When => {
  if (minutes >= clock.minutes) {
    return at(0, minutes);
  }
  return evening || clock.minutes - minutes < PASSED_LONG_AGO ? NOW : at(1, minutes);
};

const whenTyped = (moment: TypedMoment, clock: WallClock): When => {
  const { minutes } = moment;
  const day = dayOf(moment, clock);
  if (day === undefined) {
    return minutes === undefined ? NOW : hourTodayOf(minutes, moment.evening === true, clock);
  }
  if (minutes === undefined) {
    return { kind: 'day', daysAhead: day };
  }
  if (day === 0 && minutes < clock.minutes) {
    return NOW;
  }
  return at(minutes < NIGHT_ENDS ? day + 1 : day, minutes);
};

const DAY_CHOICES: readonly number[] = Array.from({ length: DAYS_OFFERED }, (_, day) => day);

const hourChoiceAt = (rank: number): number => (NIGHT_ENDS + rank * HALF_HOUR) % MINUTES_A_DAY;

const HOUR_CHOICES: readonly number[] = Array.from({ length: MINUTES_A_DAY / HALF_HOUR }, (_, rank) =>
  hourChoiceAt(rank)
).filter((minutes) => minutes <= LATEST_NIGHT_HOUR || minutes >= NIGHT_ENDS);

const whenOf = (choice: MomentChoice, { minutes }: WallClock): When => {
  switch (choice) {
    case 'now':
      return NOW;
    case 'noon':
      return at(minutes > NOON ? 1 : 0, NOON);
    case 'tonight':
      return minutes >= EVENING ? NOW : at(0, EVENING);
    case 'tomorrow-night':
      return at(1, EVENING);
    default:
      return choice.minutes === undefined
        ? { kind: 'day', daysAhead: choice.day }
        : at(choice.minutes < NIGHT_ENDS ? choice.day + 1 : choice.day, choice.minutes);
  }
};

const DEFAULT_CHOICE: DayAndHour = { day: 0, minutes: EVENING };

const dayAndHourOf = (when: When | undefined): DayAndHour => {
  if (when === undefined || when.kind === 'now') {
    return DEFAULT_CHOICE;
  }
  if (when.kind === 'day') {
    return { day: when.daysAhead };
  }
  return { day: when.minutes < NIGHT_ENDS ? when.daysAhead - 1 : when.daysAhead, minutes: when.minutes };
};

const laterOf = (when: When | undefined): Later | undefined => {
  if (when?.kind === 'day') {
    return { daysAhead: when.daysAhead };
  }
  return when?.kind === 'at' ? { daysAhead: when.daysAhead, minutes: when.minutes } : undefined;
};

export {
  DAY_CHOICES,
  dayAndHourOf,
  HOUR_CHOICES,
  hourChoiceAt,
  laterOf,
  type MomentChoice,
  type TypedMoment,
  type WallClock,
  type When,
  whenOf,
  whenTyped
};
