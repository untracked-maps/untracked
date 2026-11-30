import { CATEGORY_KEYS, type CategoryChoice, type CategoryKey, rowOf } from '../../../domain/categories';
import { normalised, wordsIn } from '../../../domain/text';
import CATEGORY_WORDS from './category-words.json' with { type: 'json' };

type FindCategory = (query: string, choice: CategoryChoice) => CategoryKey | undefined;

type Vocabulary = {
  readonly category: CategoryKey;
  readonly words: ReadonlySet<string>;
};

const PHRASES: Readonly<Record<CategoryKey, readonly string[]>> = CATEGORY_WORDS.categories;

const FILLERS: ReadonlySet<string> = new Set(CATEGORY_WORDS.fillers.map(normalised));

const isMeaningful = (word: string): boolean => !FILLERS.has(word);

const wordsOf = (text: string): readonly string[] => wordsIn(normalised(text));

const VOCABULARIES: readonly Vocabulary[] = CATEGORY_KEYS.map((category) => ({
  category,
  words: new Set(PHRASES[category].flatMap(wordsOf).filter(isMeaningful))
}));

const withNamesIn =
  (choice: CategoryChoice) =>
  ({ category, words }: Vocabulary): Vocabulary => {
    const given = choice.find((customised) => customised.category === category)?.name;
    return given === undefined
      ? { category, words }
      : { category, words: new Set([...words, ...wordsOf(given).filter(isMeaningful)]) };
  };

const inOrderOf = (choice: CategoryChoice): readonly Vocabulary[] => {
  const row = rowOf(choice).map(({ category }) => category);
  const first = row.flatMap((category) => VOCABULARIES.filter((vocabulary) => vocabulary.category === category));
  const others = VOCABULARIES.filter(({ category }) => !row.includes(category));
  return [...first, ...others].map(withNamesIn(choice));
};

const isNamedIn =
  (typed: readonly string[]) =>
  ({ words }: Vocabulary): boolean =>
    typed.some((word) => words.has(word)) && typed.every((word) => words.has(word) || FILLERS.has(word));

const categoryNamedIn: FindCategory = (query, choice) => inOrderOf(choice).find(isNamedIn(wordsOf(query)))?.category;

export { categoryNamedIn, type FindCategory };
