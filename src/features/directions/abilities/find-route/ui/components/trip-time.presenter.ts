import type { TripTime } from '../../domain/trip';

type TimeWords = {
  readonly leaveNow: () => string;
  readonly leaveOn: (day: string, time: string) => string;
  readonly arriveOn: (day: string, time: string) => string;
  readonly today: () => string;
  readonly tomorrow: () => string;
};

type TimeChoice = 'now' | TripTime['kind'];

type Clock = { readonly now: Date; readonly locale: string; readonly timeZone: string };

type Part = 'year' | 'month' | 'day' | 'hour' | 'minute';

const MILLISECONDS_PER_DAY = 86_400_000;
const DATE_LENGTH = 10;
const WALL = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/u;

const partsOf = (at: Date, timeZone: string): Readonly<Record<Part, string>> => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).formatToParts(at);
  const partText = (type: Part): string => String(parts.find((part) => part.type === type)?.value);
  return {
    year: partText('year'),
    month: partText('month'),
    day: partText('day'),
    hour: partText('hour'),
    minute: partText('minute')
  };
};

const wallTextOf = (at: Date, timeZone: string): string => {
  const { year, month, day, hour, minute } = partsOf(at, timeZone);
  return `${year}-${month}-${day}T${hour}:${minute}`;
};

const asUtc = (wall: string): number => Date.parse(`${wall}Z`);

const instantOf = (wall: string, timeZone: string): Date | undefined => {
  if (!WALL.test(wall) || Number.isNaN(asUtc(wall))) {
    return undefined;
  }
  const guess = asUtc(wall);
  const shift = asUtc(wallTextOf(new Date(guess), timeZone)) - guess;
  const first = guess - shift;
  return new Date(guess - (asUtc(wallTextOf(new Date(first), timeZone)) - first));
};

const dayNumberOf = (at: Date, timeZone: string): number =>
  asUtc(`${wallTextOf(at, timeZone).slice(0, DATE_LENGTH)}T00:00`) / MILLISECONDS_PER_DAY;

const dayText = (at: Date, { now, locale, timeZone }: Clock, words: TimeWords): string => {
  const days = dayNumberOf(at, timeZone) - dayNumberOf(now, timeZone);
  if (days === 0) {
    return words.today();
  }
  return days === 1
    ? words.tomorrow()
    : new Intl.DateTimeFormat(locale, { timeZone, weekday: 'short', day: 'numeric', month: 'short' }).format(at);
};

const clockText = (at: Date, locale: string, timeZone: string): string =>
  new Intl.DateTimeFormat(locale, { timeZone, hour: '2-digit', minute: '2-digit' }).format(at);

const timeLabelOf = (when: TripTime | undefined, clock: Clock, words: TimeWords): string => {
  if (when === undefined) {
    return words.leaveNow();
  }
  const say = when.kind === 'leave' ? words.leaveOn : words.arriveOn;
  return say(dayText(when.at, clock, words), clockText(when.at, clock.locale, clock.timeZone));
};

const chosenTime = (choice: TimeChoice, wall: string, timeZone: string): TripTime | undefined => {
  const at = choice === 'now' ? undefined : instantOf(wall, timeZone);
  return choice === 'now' || at === undefined ? undefined : { kind: choice, at };
};

export { type Clock, chosenTime, clockText, instantOf, type TimeChoice, type TimeWords, timeLabelOf, wallTextOf };
