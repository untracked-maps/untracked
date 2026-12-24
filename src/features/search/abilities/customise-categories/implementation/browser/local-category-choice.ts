import { defer, type Observable, of } from 'rxjs';
import { keepIfPossible } from '#libraries/keep-if-possible/keep-if-possible';
import { type CategoryChoice, ROW_KEYS, type RowKey } from '../../../../domain/categories';
import type { StoreChoice, StoredChoice } from '../../domain/customise-categories';

const CHOICE_KEY = 'untracked-maps.categories';

type ChoiceStorage = Pick<Storage, 'getItem' | 'setItem'>;

type LocalCategoryChoice = {
  readonly storedChoice: StoredChoice;
  readonly storeChoice: StoreChoice;
};

type Fields = Readonly<Record<string, unknown>>;

const KNOWN_CATEGORIES: ReadonlySet<unknown> = new Set(ROW_KEYS);

const isCategory = (value: unknown): value is RowKey => KNOWN_CATEGORIES.has(value);

const customisedOf = (value: unknown): CategoryChoice => {
  const fields: Fields = Object.fromEntries(Object.entries(new Object(value)));
  const { category, name, hidden } = fields;
  return isCategory(category)
    ? [{ category, ...(typeof name === 'string' ? { name } : {}), ...(hidden === true ? { hidden } : {}) }]
    : [];
};

const parsed = (text: string | null): unknown => {
  try {
    return JSON.parse(String(text));
  } catch {
    return {};
  }
};

const choiceIn = (text: string | null): CategoryChoice => {
  const value = parsed(text);
  return Array.isArray(value) ? value.flatMap(customisedOf) : [];
};

const localCategoryChoice = (storage: ChoiceStorage): LocalCategoryChoice => ({
  storedChoice: (): Observable<CategoryChoice> => defer(() => of(choiceIn(storage.getItem(CHOICE_KEY)))),
  storeChoice: (choice): Observable<void> =>
    defer(() => {
      keepIfPossible(storage, CHOICE_KEY, JSON.stringify(choice));
      return of(undefined);
    })
});

export { localCategoryChoice };
