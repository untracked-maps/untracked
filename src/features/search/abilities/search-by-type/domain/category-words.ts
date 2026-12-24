import { type CategoryChoice, type CategoryKey, MY_PLACES, ROW_KEYS, type RowKey, rowOf } from '../../../domain/categories';
import { normalised, wordsIn } from '../../../domain/text';
import CATEGORY_WORDS from './category-words.json' with { type: 'json' };
import type { TableFilter } from './list-filters';
import type { WallClock, When } from './moments';
import { whenTyped } from './typed-moment';
import { type Typed, typedOf } from './typed-request';

type CategoryRequest = {
  readonly category: CategoryKey;
  readonly when?: When;
  readonly criteria?: readonly TableFilter[];
  readonly dish?: string;
};

type Request = CategoryRequest | (Omit<CategoryRequest, 'category'> & { readonly category: typeof MY_PLACES });

type FindCategory = (query: string, choice: CategoryChoice, clock?: WallClock) => Request | undefined;

const DISH_CATEGORY: CategoryKey = 'restaurants';

const SUNDAY_MIDNIGHT: WallClock = { weekday: 0, minutes: 0 };

type Vocabulary = {
  readonly category: RowKey;
  readonly words: ReadonlySet<string>;
};

const PHRASES: Readonly<Record<RowKey, readonly string[]>> = CATEGORY_WORDS.categories;

const FILLERS: ReadonlySet<string> = new Set(CATEGORY_WORDS.fillers.map(normalised));

const isFiller = (word: string): boolean => FILLERS.has(word);

const isMeaningful = (word: string): boolean => !isFiller(word);

const wordsOf = (text: string): readonly string[] => wordsIn(normalised(text));

const VOCABULARIES: readonly Vocabulary[] = ROW_KEYS.map((category) => ({
  category,
  words: new Set(PHRASES[category].flatMap(wordsOf).filter(isMeaningful))
}));

const TOGETHER: Readonly<Partial<Record<RowKey, readonly string[]>>> = CATEGORY_WORDS.together;

const phraseOf = (words: readonly string[]): string => words.filter(isMeaningful).join(' ');

const namedTogether = (typed: string): RowKey | undefined =>
  ROW_KEYS.find((category) => TOGETHER[category]?.some((phrase) => phraseOf(wordsOf(phrase)) === typed));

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
  return [...first, ...VOCABULARIES].map(withNamesIn(choice));
};

const isNamedIn =
  (typed: readonly string[]) =>
  ({ words }: Vocabulary): boolean =>
    typed.some((word) => words.has(word)) && typed.every((word) => words.has(word) || FILLERS.has(word));

const categoryOf = ({ rest, dish, criteria }: Typed, choice: CategoryChoice): RowKey | undefined => {
  const named = namedTogether(phraseOf(rest)) ?? inOrderOf(choice).find(isNamedIn(rest))?.category;
  const served = dish !== undefined || criteria.includes('vegetarian');
  const category = named ?? (served && rest.every(isFiller) ? DISH_CATEGORY : undefined);
  return dish === undefined || category === DISH_CATEGORY ? category : undefined;
};

const CATEGORY_WORDS_ALL: ReadonlySet<string> = new Set(VOCABULARIES.flatMap(({ words }) => Array.from(words)));

const isCategoryWord = (word: string): boolean => CATEGORY_WORDS_ALL.has(word);

const isNothing = (): boolean => false;

const requestOf = (category: RowKey, { moment, criteria, dish }: Typed, clock: WallClock): Request | undefined => {
  if (category === MY_PLACES) {
    return moment === undefined && criteria.length === 0 ? { category } : undefined;
  }
  return {
    category,
    ...(moment === undefined ? {} : { when: whenTyped(moment, clock) }),
    ...(criteria.length === 0 ? {} : { criteria }),
    ...(dish === undefined ? {} : { dish })
  };
};

const categoryNamedIn: FindCategory = (query, choice, clock = SUNDAY_MIDNIGHT) => {
  const words = wordsOf(query);
  const kept = typedOf(words, isCategoryWord);
  const keptCategory = categoryOf(kept, choice);
  const typed = keptCategory === undefined ? typedOf(words, isNothing) : kept;
  const category = keptCategory ?? categoryOf(typed, choice);
  return category === undefined ? undefined : requestOf(category, typed, clock);
};

export { type CategoryRequest, categoryNamedIn, type FindCategory, type Request };
