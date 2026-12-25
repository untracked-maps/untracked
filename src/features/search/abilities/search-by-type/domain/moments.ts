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

const DAY_CHOICES: readonly number[] = Array.from({ length: DAYS_OFFERED }, (_, day) => day);

const hourChoiceAt = (rank: number): number => (NIGHT_ENDS + rank * HALF_HOUR) % MINUTES_A_DAY;

const HOUR_CHOICES: readonly number[] = Array.from({ length: MINUTES_A_DAY / HALF_HOUR }, (_, rank) =>
  hourChoiceAt(rank)
).filter((minutes) => minutes <= LATEST_NIGHT_HOUR || minutes >= NIGHT_ENDS);

const sinceNightEnds = (minutes: number): number => (minutes - NIGHT_ENDS + MINUTES_A_DAY) % MINUTES_A_DAY;

const hourChoicesWith = (asked: number | undefined): readonly number[] =>
  asked === undefined || HOUR_CHOICES.includes(asked)
    ? HOUR_CHOICES
    : [...HOUR_CHOICES, asked].toSorted((one, other) => sinceNightEnds(one) - sinceNightEnds(other));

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
  at,
  DAY_CHOICES,
  dayAndHourOf,
  hourChoicesWith,
  laterOf,
  type MomentChoice,
  NIGHT_ENDS,
  NOW,
  type TypedMoment,
  type WallClock,
  type When,
  whenOf
};
