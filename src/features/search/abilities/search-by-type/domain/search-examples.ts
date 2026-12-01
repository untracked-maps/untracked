import { combineLatest, map, type Observable } from 'rxjs';
import type { CategoryChoice } from '../../../domain/categories';
import { finderOnWake, type LoadCategoryFinder } from './named-category';

type SearchExamplesPorts = {
  readonly loadCategoryFinder: LoadCategoryFinder;
};

type SearchExamplesInputs = {
  readonly wake: Observable<void>;
  readonly choice: Observable<CategoryChoice>;
  readonly recentsKept: Observable<boolean>;
};

const searchExamples =
  ({ loadCategoryFinder }: SearchExamplesPorts) =>
  (examples: readonly string[]) =>
  ({ wake, choice, recentsKept }: SearchExamplesInputs): Observable<readonly string[]> =>
    combineLatest([finderOnWake(loadCategoryFinder, wake), choice, recentsKept]).pipe(
      map(([findCategory, chosen, kept]) => examples.filter((example) => !kept && findCategory(example, chosen) !== undefined))
    );

export { searchExamples };
