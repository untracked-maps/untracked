import ABBREVIATIONS from './abbreviations.json' with { type: 'json' };
import NICKNAMES from './nicknames.json' with { type: 'json' };
import { normalised, wordsIn } from './text';

const ELISION = /\b(?<letter>[a-z]) (?=[a-z0-9])/gu;

const STOP_WORDS: ReadonlySet<string> = new Set([
  'a',
  'and',
  'au',
  'aux',
  'd',
  'de',
  'des',
  'du',
  'en',
  'et',
  'l',
  'la',
  'le',
  'les',
  'of',
  'paris',
  'sure',
  'the'
]);

const IN_FULL: ReadonlyMap<string, readonly string[]> = new Map(
  Object.entries({ ...ABBREVIATIONS, ...NICKNAMES }).map(([short, full]): readonly [string, readonly string[]] => [
    short,
    wordsIn(normalised(full))
  ])
);

const inFull = (word: string): readonly string[] => IN_FULL.get(word) ?? [word];

const isSignificant = (word: string): boolean => !STOP_WORDS.has(word);

const significantWordsOf = (text: string): readonly string[] => wordsIn(normalised(text)).flatMap(inFull).filter(isSignificant);

const queryWordsOf = (query: string): readonly string[] => {
  const significant = significantWordsOf(query);
  return significant.length > 0 ? significant : wordsIn(normalised(query));
};

const significantWordCountOf = (name: string): number => Math.max(1, significantWordsOf(name).length);

const indexedWordsOf = (name: string): readonly string[] => {
  const words = wordsIn(normalised(name));
  return [...new Set([...words, ...words.flatMap(inFull), ...wordsIn(words.join(' ').replace(ELISION, '$<letter>'))])];
};

export { indexedWordsOf, inFull, isSignificant, queryWordsOf, significantWordCountOf };
