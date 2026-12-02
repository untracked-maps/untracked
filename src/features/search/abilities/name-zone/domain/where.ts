import type { KnownOutline } from '../../../domain/outline';
import type { Place } from '../../../domain/place';
import { normalised, wordsIn } from '../../../domain/text';
import { inFull } from '../../../domain/words';
import type { Where, Zone } from '../../../domain/zone';
import WORDS from './where.json' with { type: 'json' };
import { zonesOf } from './zones';

type FindWhere = (query: string) => Where | undefined;

type Token = {
  readonly text: string;
  readonly words: readonly string[];
};

const JOINING: ReadonlySet<string> = new Set([...WORDS.near, ...WORDS.articles]);

const NEAR: ReadonlySet<string> = new Set(WORDS.near);

const STREETS: ReadonlySet<string> = new Set(WORDS.streets);

const NUMBER_SUFFIXES: ReadonlySet<string> = new Set(WORDS.numbers);

const STATION_WORDS: ReadonlySet<string> = new Set(WORDS.stations);

const ARRONDISSEMENT_WORDS: ReadonlySet<string> = new Set(WORDS.arrondissements);

const MOST_WHERE_TOKENS = 6;

const ORDINAL = /^(?<number>\d{1,2})(?:e|eme|ieme|er|ere)$/u;

const POSTCODE = /^750(?<number>\d{2})$/u;

const BARE_NUMBER = /^(?<number>\d{1,2})$/u;

const HOUSE_NUMBER = /^\d+$/u;

const SPACES = /\s+/u;

const LAST_ARRONDISSEMENT = 20;

const tokensOf = (query: string): readonly Token[] =>
  query
    .trim()
    .split(SPACES)
    .map((text) => ({ text, words: wordsIn(normalised(text)) }))
    .filter(({ words }) => words.length > 0);

const wordsOf = (tokens: readonly Token[]): readonly string[] => tokens.flatMap(({ words }) => words).flatMap(inFull);

const isOneOf =
  (set: ReadonlySet<string>) =>
  ({ words }: Token): boolean =>
    words.every((word) => set.has(word));

const isJoining = isOneOf(JOINING);

const textOf = (tokens: readonly Token[]): string => tokens.map(({ text }) => text).join(' ');

const withoutTrailing = (tokens: readonly Token[]): readonly Token[] => {
  const last = tokens.findLastIndex((token) => !isJoining(token));
  return tokens.slice(0, last + 1);
};

const withoutLeading = (tokens: readonly Token[]): readonly Token[] => {
  const first = tokens.findIndex((token) => !isJoining(token));
  return first === -1 ? [] : tokens.slice(first);
};

const patternsFor = (words: readonly string[]): readonly RegExp[] =>
  words.includes('paris') ? [ORDINAL, POSTCODE, BARE_NUMBER] : [ORDINAL, POSTCODE];

const numberIn = (words: readonly string[], [word, ...others]: readonly string[]): number | undefined => {
  const number = Number(
    patternsFor(words)
      .map((pattern) => pattern.exec(String(word))?.groups?.['number'])
      .find((found) => found !== undefined)
  );
  return others.length === 0 && number >= 1 && number <= LAST_ARRONDISSEMENT ? number : undefined;
};

const arrondissementOf = (words: readonly string[], zones: readonly Zone[]): Zone | undefined => {
  const number = numberIn(
    words,
    words.filter((word) => !ARRONDISSEMENT_WORDS.has(word))
  );
  const postcode = `750${String(number).padStart(2, '0')}`;
  return number === undefined ? undefined : zones.find((zone) => zone.postcode === postcode);
};

const stationWordsOf = (words: readonly string[]): string => words.filter((word) => !STATION_WORDS.has(word)).join(' ');

const stationOf = (words: readonly string[], zones: readonly Zone[]): Zone | undefined => {
  const named = stationWordsOf(words);
  return named === ''
    ? undefined
    : zones.find(
        ({ name, postcode }) => postcode === undefined && stationWordsOf(wordsIn(normalised(name)).flatMap(inFull)) === named
      );
};

const zoneOf = (tokens: readonly Token[], zones: readonly Zone[]): Zone | undefined => {
  const words = wordsOf(tokens);
  return stationOf(words, zones) ?? arrondissementOf(words, zones);
};

const whereFrom = (what: readonly Token[], zone: Zone | undefined): readonly Where[] =>
  what.length > 0 && zone !== undefined ? [{ what: textOf(what), zone }] : [];

const zoneSplitOf = (tokens: readonly Token[], zones: readonly Zone[]): Where | undefined => {
  const longest = Math.min(MOST_WHERE_TOKENS, tokens.length - 1);
  const sizes = Array.from({ length: longest }, (_, index) => longest - index);
  const atEnd = sizes.flatMap((size) => whereFrom(withoutTrailing(tokens.slice(0, -size)), zoneOf(tokens.slice(-size), zones)));
  const atStart = sizes.flatMap((size) => whereFrom(withoutLeading(tokens.slice(size)), zoneOf(tokens.slice(0, size), zones)));
  return [...atEnd, ...atStart][0];
};

const unknownSplitOf = (tokens: readonly Token[]): Where | undefined => {
  const near = tokens.findIndex((token, index) => index > 0 && isOneOf(NEAR)(token));
  const what = withoutTrailing(tokens.slice(0, Math.max(near, 0)));
  const unknown = withoutLeading(tokens.slice(near + 1));
  return near > 0 && what.length > 0 && unknown.length > 0 ? { what: textOf(what), unknown: textOf(unknown) } : undefined;
};

const startsWithStreet = (tokens: readonly Token[]): boolean => {
  const [first] = tokens.filter(({ words }) => !words.every((word) => HOUSE_NUMBER.test(word) || NUMBER_SUFFIXES.has(word)));
  return first !== undefined && STREETS.has(String(first.words[0]));
};

const whereIn = (query: string, zones: readonly Zone[]): Where | undefined => {
  const tokens = tokensOf(query);
  if (tokens.length < 2 || startsWithStreet(tokens)) {
    return undefined;
  }
  return zoneSplitOf(tokens, zones) ?? unknownSplitOf(tokens);
};

const whereFinderOf = (places: readonly Place[], outlines: readonly KnownOutline[]): FindWhere => {
  const zones = zonesOf(places, outlines);
  return (query) => whereIn(query, zones);
};

export { type FindWhere, whereFinderOf, whereIn };
