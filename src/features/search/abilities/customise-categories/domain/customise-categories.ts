import {
  catchError,
  concat,
  concatMap,
  defer,
  EMPTY,
  ignoreElements,
  map,
  type Observable,
  of,
  scan,
  shareReplay,
  startWith,
  switchMap,
  take
} from 'rxjs';
import {
  type CategoryChoice,
  CHIPS,
  type CustomisedCategory,
  isShown,
  MY_PLACES,
  type RowKey
} from '../../../domain/categories';
import { categoriesOf, EDITABLE, type GroupKey } from './category-groups';
import { categoriesMissing, isMissingFrom, type SentCategory } from './category-transfers';

type CategoryEdit =
  | { readonly kind: 'shown'; readonly category: RowKey; readonly shown: boolean }
  | { readonly kind: 'moved'; readonly category: RowKey; readonly by: -1 | 1 }
  | { readonly kind: 'named'; readonly category: RowKey; readonly name: string }
  | { readonly kind: 'group'; readonly group: GroupKey; readonly shown: boolean }
  | { readonly kind: 'received'; readonly categories: readonly SentCategory[] }
  | { readonly kind: 'reset' }
  | { readonly kind: 'undone' };

type StoredChoice = () => Observable<CategoryChoice>;

type StoreChoice = (choice: CategoryChoice) => Observable<void>;

type CustomiseCategoriesPorts = {
  readonly storedChoice: StoredChoice;
  readonly storeChoice: StoreChoice;
};

type CustomiseCategoriesInputs = {
  readonly edits: Observable<CategoryEdit>;
};

type Kept = {
  readonly choice: CategoryChoice;
  readonly before: CategoryChoice | undefined;
};

const LONGEST_NAME = 20;

const isHidden = (customised: CustomisedCategory): boolean => !isShown(customised);

const nameOf = (name: string | undefined): string | undefined => {
  const trimmed = name?.trim().slice(0, LONGEST_NAME).trim();
  return trimmed === '' ? undefined : trimmed;
};

const customisedOf = (category: RowKey, name: string | undefined, shown: boolean): CustomisedCategory => {
  const given = nameOf(name);
  const hidden = shown ? {} : ({ hidden: true } as const);
  return { category, ...(given === undefined ? {} : { name: given }), ...hidden };
};

const shownAs = (customised: CustomisedCategory, shown: boolean): CustomisedCategory =>
  customisedOf(customised.category, customised.name, shown);

const isEditable = ({ category }: CustomisedCategory): boolean => EDITABLE.includes(category);

const isFirstOf = (customised: CustomisedCategory, index: number, all: CategoryChoice): boolean =>
  all.findIndex(({ category }) => category === customised.category) === index;

const ordered = (choice: CategoryChoice): CategoryChoice => [...choice.filter(isShown), ...choice.filter(isHidden)];

const ORIGINAL_CHOICE: CategoryChoice = [
  ...CHIPS.map((category) => customisedOf(category, undefined, true)),
  ...EDITABLE.filter((category) => !CHIPS.includes(category)).map((category) => customisedOf(category, undefined, false))
];

const isLead = ({ category }: CustomisedCategory): boolean => category === MY_PLACES;

const choiceFrom = (stored: CategoryChoice): CategoryChoice => {
  const read = stored
    .filter(isEditable)
    .filter(isFirstOf)
    .map((customised) => shownAs(customised, isShown(customised)));
  const missing = ORIGINAL_CHOICE.filter(isMissingFrom(read));
  return ordered([...missing.filter(isLead), ...read, ...missing.filter((customised) => !isLead(customised))]);
};

const without = (choice: CategoryChoice, categories: readonly RowKey[]): CategoryChoice =>
  choice.filter(({ category }) => !categories.includes(category));

const picked = (choice: CategoryChoice, categories: readonly RowKey[]): CategoryChoice =>
  categories.flatMap((category) => choice.filter((customised) => customised.category === category));

const switchedIn = (choice: CategoryChoice, categories: readonly RowKey[], shown: boolean): CategoryChoice => {
  const moving = picked(choice, categories).filter((customised) => isShown(customised) !== shown);
  const rest = without(
    choice,
    moving.map(({ category }) => category)
  );
  return [...rest.filter(isShown), ...moving.map((customised) => shownAs(customised, shown)), ...rest.filter(isHidden)];
};

const movedBy = (choice: CategoryChoice, category: RowKey, by: -1 | 1): CategoryChoice => {
  const row = choice.filter(isShown);
  const from = row.findIndex((customised) => customised.category === category);
  const moving = row[from];
  const target = row[from + by];
  if (moving === undefined || target === undefined) {
    return choice;
  }
  const placed = (customised: CustomisedCategory, index: number): CustomisedCategory => {
    if (index === from) {
      return target;
    }
    return index === from + by ? moving : customised;
  };
  return [...row.map(placed), ...choice.filter(isHidden)];
};

const namedAs = (choice: CategoryChoice, category: RowKey, name: string): CategoryChoice =>
  choice.map((customised) =>
    customised.category === category ? customisedOf(category, name, isShown(customised)) : customised
  );

const receivedIn = (choice: CategoryChoice, sent: readonly SentCategory[]): CategoryChoice => {
  const missing = categoriesMissing(choice, sent).map((customised) => shownAs(customised, true));
  return [...choice.filter(isShown), ...missing, ...choice.filter(isHidden).filter(isMissingFrom(missing))];
};

const changed = (choice: CategoryChoice, edit: CategoryEdit): CategoryChoice => {
  switch (edit.kind) {
    case 'shown':
      return switchedIn(choice, [edit.category], edit.shown);
    case 'moved':
      return movedBy(choice, edit.category, edit.by);
    case 'named':
      return namedAs(choice, edit.category, edit.name);
    case 'group':
      return switchedIn(choice, categoriesOf(edit.group), edit.shown);
    case 'received':
      return receivedIn(choice, edit.categories);
    default:
      return ORIGINAL_CHOICE;
  }
};

const isWhole = (edit: CategoryEdit): boolean => edit.kind === 'group' || edit.kind === 'reset';

const keptAfter = ({ choice, before }: Kept, edit: CategoryEdit): Kept => {
  if (edit.kind === 'undone') {
    return { choice: before ?? choice, before: undefined };
  }
  return { choice: changed(choice, edit), before: isWhole(edit) ? choice : undefined };
};

const storedWith =
  (storeChoice: StoreChoice) =>
  (choice: CategoryChoice): Observable<CategoryChoice> =>
    concat(
      storeChoice(choice).pipe(
        catchError(() => EMPTY),
        ignoreElements()
      ),
      of(choice)
    );

const readFrom = (storedChoice: StoredChoice): Observable<CategoryChoice> =>
  defer(storedChoice).pipe(
    take(1),
    map(choiceFrom),
    catchError(() => of(ORIGINAL_CHOICE))
  );

const customiseCategories =
  ({ storedChoice, storeChoice }: CustomiseCategoriesPorts) =>
  ({ edits }: CustomiseCategoriesInputs): Observable<CategoryChoice> =>
    readFrom(storedChoice).pipe(
      switchMap((stored) =>
        edits.pipe(
          scan(keptAfter, { choice: stored, before: undefined }),
          map(({ choice }) => choice),
          concatMap(storedWith(storeChoice)),
          startWith(stored)
        )
      ),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export { type CategoryEdit, customiseCategories, ORIGINAL_CHOICE, type StoreChoice, type StoredChoice };
