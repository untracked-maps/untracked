import type { TableFilter } from './list-filters';
import type { TypedMoment } from './moments';
import WORDS from './typed-words.json' with { type: 'json' };

type Typed = {
  readonly rest: readonly string[];
  readonly moment?: TypedMoment;
  readonly criteria: readonly TableFilter[];
  readonly dish?: string;
};

type Piece = Omit<Typed, 'rest' | 'criteria'> & { readonly criterion?: TableFilter };

type Match = {
  readonly size: number;
  readonly piece: Piece;
};

const NOW: ReadonlySet<string> = new Set(WORDS.now);

const LEADING: ReadonlySet<string> = new Set(WORDS.leading);

const EVENINGS: ReadonlySet<string> = new Set(WORDS.evenings);

const DAYS: ReadonlyMap<string, number> = new Map(Object.entries(WORDS.days));

const WEEKDAYS: ReadonlyMap<string, number> = new Map(Object.entries(WORDS.weekdays));

const PARTS: ReadonlyMap<string, number> = new Map(Object.entries(WORDS.parts));

const CRITERIA: ReadonlyMap<string, string> = new Map(Object.entries(WORDS.criteria));

const DISHES: ReadonlyMap<string, string> = new Map(Object.entries(WORDS.dishes));

const HOUR = /^(?<hour>\d{1,2})h(?<minute>\d{2})?$/u;

const NUMBER = /^\d{1,2}$/u;

const MINUTE = /^\d{2}$/u;

const MINUTES_AN_HOUR = 60;

const HOURS_A_DAY = 24;

const ONE_WORD = 1;

const TWO_WORDS = 2;

const THREE_WORDS = 3;

const NOTHING: Typed = { rest: [], criteria: [] };

const isCriterion = (word: string | undefined): word is TableFilter =>
  word === 'terrace' || word === 'takeaway' || word === 'wheelchair' || word === 'vegetarian';

const hourMatch = (hour: string | undefined, minute: string | undefined, size: number): Match | undefined => {
  const [hours, minutes] = [Number(hour), Number(minute ?? 0)];
  return hours < HOURS_A_DAY && minutes < MINUTES_AN_HOUR
    ? { size, piece: { moment: { minutes: hours * MINUTES_AN_HOUR + minutes } } }
    : undefined;
};

const hourAt = ([first = '', second = '', third = '']: readonly string[]): Match | undefined => {
  const written = HOUR.exec(first)?.groups;
  if (written !== undefined) {
    return hourMatch(written['hour'], written['minute'], ONE_WORD);
  }
  if (!NUMBER.test(first)) {
    return undefined;
  }
  if (second === 'h') {
    return MINUTE.test(third) ? hourMatch(first, third, THREE_WORDS) : hourMatch(first, undefined, TWO_WORDS);
  }
  return MINUTE.test(second) ? hourMatch(first, second, TWO_WORDS) : undefined;
};

const phraseMatch = (phrase: string, size: number): Match | undefined => {
  const part = PARTS.get(phrase);
  const criterion = CRITERIA.get(phrase);
  const pieces: readonly (Piece | undefined)[] = [
    DAYS.has(phrase) ? { moment: { ahead: Number(DAYS.get(phrase)) } } : undefined,
    WEEKDAYS.has(phrase) ? { moment: { weekday: Number(WEEKDAYS.get(phrase)) } } : undefined,
    part === undefined ? undefined : { moment: { minutes: part, ...(EVENINGS.has(phrase) ? { evening: true } : {}) } },
    NOW.has(phrase) ? { moment: { now: true } } : undefined,
    isCriterion(criterion) ? { criterion } : undefined,
    DISHES.has(phrase) ? { dish: String(DISHES.get(phrase)) } : undefined
  ];
  const piece = pieces.find((found) => found !== undefined);
  return piece === undefined ? undefined : { size, piece };
};

const matchOf = (words: readonly string[]): Match | undefined =>
  hourAt(words) ?? phraseMatch(words.slice(0, TWO_WORDS).join(' '), TWO_WORDS) ?? phraseMatch(String(words[0]), ONE_WORD);

const leadMatchOf = (words: readonly string[]): Match | undefined => {
  const match = LEADING.has(String(words[0])) ? matchOf(words.slice(1)) : undefined;
  return match === undefined ? matchOf(words) : { ...match, size: match.size + 1 };
};

const withPiece = (typed: Typed, { moment, criterion, dish }: Piece): Typed => ({
  ...typed,
  ...(moment === undefined ? {} : { moment: { ...typed.moment, ...moment } }),
  ...(dish === undefined ? {} : { dish }),
  criteria: criterion === undefined || typed.criteria.includes(criterion) ? typed.criteria : [...typed.criteria, criterion]
});

const typedOf = (words: readonly string[], kept: (word: string) => boolean, typed: Typed = NOTHING): Typed => {
  if (words.length === 0) {
    return typed;
  }
  const [first = ''] = words;
  const match = kept(first) ? undefined : leadMatchOf(words);
  return match === undefined
    ? typedOf(words.slice(1), kept, { ...typed, rest: [...typed.rest, first] })
    : typedOf(words.slice(match.size), kept, withPiece(typed, match.piece));
};

export { type Typed, typedOf };
