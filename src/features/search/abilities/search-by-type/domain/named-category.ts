import {
  catchError,
  combineLatest,
  distinctUntilChanged,
  map,
  type Observable,
  of,
  shareReplay,
  startWith,
  switchMap,
  take
} from 'rxjs';
import type { CategoryChoice, CategoryKey } from '../../../domain/categories';
import type { Where, Zone } from '../../../domain/zone';
import type { FindCategory } from './category-words';

type LoadCategoryFinder = () => Observable<FindCategory>;

type NamedCategoryPorts = {
  readonly loadCategoryFinder: LoadCategoryFinder;
};

type NamedCategoryInputs = {
  readonly wake: Observable<void>;
  readonly query: Observable<string>;
  readonly choice: Observable<CategoryChoice>;
  readonly where?: Observable<Where | undefined>;
};

type NamedCategory =
  | { readonly category: CategoryKey }
  | { readonly category: CategoryKey; readonly zone: Zone }
  | { readonly category: CategoryKey; readonly unknown: string };

const FINDS_NOTHING: FindCategory = () => undefined;

const finderOnWake = (loadCategoryFinder: LoadCategoryFinder, wake: Observable<void>): Observable<FindCategory> =>
  wake.pipe(
    take(1),
    switchMap(() => loadCategoryFinder().pipe(take(1))),
    catchError(() => of(FINDS_NOTHING)),
    startWith(FINDS_NOTHING)
  );

const namedOf = (
  findCategory: FindCategory,
  typed: string,
  chosen: CategoryChoice,
  where: Where | undefined
): NamedCategory | undefined => {
  const category = findCategory(typed, chosen);
  if (category !== undefined || where === undefined) {
    return category === undefined ? undefined : { category };
  }
  const zoned = findCategory(where.what, chosen);
  if (zoned === undefined) {
    return undefined;
  }
  return 'zone' in where ? { category: zoned, zone: where.zone } : { category: zoned, unknown: where.unknown };
};

const keyOf = (named: NamedCategory | undefined): string | undefined =>
  named === undefined
    ? undefined
    : JSON.stringify([
        named.category,
        'zone' in named ? named.zone.name : undefined,
        'unknown' in named ? named.unknown : undefined
      ]);

const isSame = (first: NamedCategory | undefined, second: NamedCategory | undefined): boolean => keyOf(first) === keyOf(second);

const namedCategory =
  ({ loadCategoryFinder }: NamedCategoryPorts) =>
  ({ wake, query, choice, where = of(undefined) }: NamedCategoryInputs): Observable<NamedCategory | undefined> =>
    combineLatest([finderOnWake(loadCategoryFinder, wake), query, choice, where.pipe(startWith(undefined))]).pipe(
      map(([findCategory, typed, chosen, named]) => namedOf(findCategory, typed, chosen, named)),
      startWith(undefined),
      distinctUntilChanged(isSame),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export { finderOnWake, type LoadCategoryFinder, type NamedCategory, namedCategory };
