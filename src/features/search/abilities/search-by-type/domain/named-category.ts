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
import { type CategoryChoice, type CategoryKey, MY_PLACES } from '../../../domain/categories';
import type { Where, Zone } from '../../../domain/zone';
import type { CategoryRequest, FindCategory, Request } from './category-words';
import type { TableFilter } from './list-filters';
import type { WallClock, When } from './moments';

type LoadCategoryFinder = () => Observable<FindCategory>;

type NamedCategoryPorts = {
  readonly loadCategoryFinder: LoadCategoryFinder;
};

type NamedCategoryInputs = {
  readonly wake: Observable<void>;
  readonly query: Observable<string>;
  readonly choice: Observable<CategoryChoice>;
  readonly where?: Observable<Where | undefined>;
  readonly clock?: Observable<WallClock>;
};

type Asked = {
  readonly when?: When;
  readonly active?: readonly TableFilter[];
  readonly dish?: string;
};

type NamedCategory = (
  | { readonly category: CategoryKey }
  | { readonly category: CategoryKey; readonly zone: Zone }
  | { readonly category: CategoryKey; readonly unknown: string }
) &
  Asked;

type Named = NamedCategory | (Asked & { readonly category: typeof MY_PLACES });

const UNTIMED: readonly CategoryKey[] = ['metro'];

const SUNDAY_MIDNIGHT: WallClock = { weekday: 0, minutes: 0 };

const FINDS_NOTHING: FindCategory = () => undefined;

const loadedOnWake = <Finder>(load: () => Observable<Finder>, wake: Observable<void>, nothing: Finder): Observable<Finder> =>
  wake.pipe(
    take(1),
    switchMap(() => load().pipe(take(1))),
    catchError(() => of(nothing)),
    startWith(nothing)
  );

const finderOnWake = (loadCategoryFinder: LoadCategoryFinder, wake: Observable<void>): Observable<FindCategory> =>
  loadedOnWake(loadCategoryFinder, wake, FINDS_NOTHING);

const askedOf = ({ category, when, criteria, dish }: CategoryRequest): NamedCategory =>
  UNTIMED.includes(category)
    ? { category }
    : {
        category,
        ...(when === undefined ? {} : { when }),
        ...(criteria === undefined ? {} : { active: criteria }),
        ...(dish === undefined ? {} : { dish })
      };

const namedBy = (request: Request): Named => (request.category === MY_PLACES ? { category: MY_PLACES } : askedOf(request));

const namedOf = (
  findCategory: FindCategory,
  [typed, chosen, where, clock]: readonly [string, CategoryChoice, Where | undefined, WallClock]
): Named | undefined => {
  const request = findCategory(typed, chosen, clock);
  if (request !== undefined || where === undefined) {
    return request === undefined ? undefined : namedBy(request);
  }
  const zoned = findCategory(where.what, chosen, clock);
  if (zoned === undefined || zoned.category === MY_PLACES) {
    return undefined;
  }
  const asked = askedOf(zoned);
  return 'zone' in where ? { ...asked, zone: where.zone } : { ...asked, unknown: where.unknown };
};

const keyOf = (named: Named | undefined): string => JSON.stringify([named]);

const isSame = (first: Named | undefined, second: Named | undefined): boolean => keyOf(first) === keyOf(second);

const namedCategory =
  ({ loadCategoryFinder }: NamedCategoryPorts) =>
  ({
    wake,
    query,
    choice,
    where = of(undefined),
    clock = of(SUNDAY_MIDNIGHT)
  }: NamedCategoryInputs): Observable<Named | undefined> =>
    combineLatest([finderOnWake(loadCategoryFinder, wake), query, choice, where.pipe(startWith(undefined)), clock]).pipe(
      map(([findCategory, ...asked]) => namedOf(findCategory, asked)),
      startWith(undefined),
      distinctUntilChanged(isSame),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export { finderOnWake, type LoadCategoryFinder, loadedOnWake, type Named, type NamedCategory, namedCategory };
