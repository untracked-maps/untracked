import { combineLatest, distinctUntilChanged, map, type Observable, shareReplay } from 'rxjs';
import type { CategoryChoice } from '../../../domain/categories';
import type { FindCategory } from './category-words';
import { finderOnWake, type LoadCategoryFinder } from './named-category';

type SearchExamplesPorts = {
  readonly loadCategoryFinder: LoadCategoryFinder;
};

type SearchExamplesInputs = {
  readonly wake: Observable<void>;
  readonly choice: Observable<CategoryChoice>;
  readonly recentsKept: Observable<boolean>;
};

const NO_EXAMPLE: readonly string[] = [];

const namingCategory = (examples: readonly string[], findCategory: FindCategory, choice: CategoryChoice): readonly string[] =>
  examples.filter((example) => findCategory(example, choice) !== undefined);

const sameExamples = (previous: readonly string[], next: readonly string[]): boolean =>
  previous.length === next.length && previous.every((example, index) => example === next[index]);

const searchExamples =
  ({ loadCategoryFinder }: SearchExamplesPorts) =>
  (examples: readonly string[]) =>
  ({ wake, choice, recentsKept }: SearchExamplesInputs): Observable<readonly string[]> =>
    combineLatest([finderOnWake(loadCategoryFinder, wake), choice, recentsKept]).pipe(
      map(([findCategory, chosen, kept]) => (kept ? NO_EXAMPLE : namingCategory(examples, findCategory, chosen))),
      distinctUntilChanged(sameExamples),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export { searchExamples };
