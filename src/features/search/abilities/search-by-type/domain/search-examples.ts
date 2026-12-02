import { combineLatest, map, type Observable, of } from 'rxjs';
import type { CategoryChoice } from '../../../domain/categories';
import type { Where } from '../../../domain/zone';
import type { FindCategory } from './category-words';
import { finderOnWake, type LoadCategoryFinder, loadedOnWake } from './named-category';

type FindWhere = (query: string) => Where | undefined;

type SearchExamplesPorts = {
  readonly loadCategoryFinder: LoadCategoryFinder;
  readonly loadWhereFinder?: () => Observable<FindWhere>;
};

type SearchExamplesInputs = {
  readonly wake: Observable<void>;
  readonly choice: Observable<CategoryChoice>;
  readonly recentsKept: Observable<boolean>;
};

const FINDS_NOWHERE: FindWhere = () => undefined;

const namesCategory =
  (findCategory: FindCategory, findWhere: FindWhere, chosen: CategoryChoice) =>
  (example: string): boolean => {
    const what = findWhere(example)?.what;
    return findCategory(example, chosen) !== undefined || (what !== undefined && findCategory(what, chosen) !== undefined);
  };

const searchExamples =
  ({ loadCategoryFinder, loadWhereFinder = (): Observable<FindWhere> => of(FINDS_NOWHERE) }: SearchExamplesPorts) =>
  (examples: readonly string[]) =>
  ({ wake, choice, recentsKept }: SearchExamplesInputs): Observable<readonly string[]> =>
    combineLatest([
      finderOnWake(loadCategoryFinder, wake),
      loadedOnWake(loadWhereFinder, wake, FINDS_NOWHERE),
      choice,
      recentsKept
    ]).pipe(
      map(([findCategory, findWhere, chosen, kept]) =>
        kept ? [] : examples.filter(namesCategory(findCategory, findWhere, chosen))
      )
    );

export { searchExamples };
