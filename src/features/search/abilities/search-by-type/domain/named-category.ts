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
import type { FindCategory, Request } from './category-words';
import type { TableFilter } from './list-filters';
import { type WallClock, type When, whenTyped } from './moments';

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

const askedOf = ({ category, moment, criteria, dish }: Request, clock: WallClock): NamedCategory =>
  UNTIMED.includes(category)
    ? { category }
    : {
        category,
        ...(moment === undefined ? {} : { when: whenTyped(moment, clock) }),
        ...(criteria === undefined ? {} : { active: criteria }),
        ...(dish === undefined ? {} : { dish })
      };

const namedOf = (
  findCategory: FindCategory,
  [typed, chosen, where, clock]: readonly [string, CategoryChoice, Where | undefined, WallClock]
): NamedCategory | undefined => {
  const request = findCategory(typed, chosen);
  if (request !== undefined || where === undefined) {
    return request === undefined ? undefined : askedOf(request, clock);
  }
  const zoned = findCategory(where.what, chosen);
  if (zoned === undefined) {
    return undefined;
  }
  const asked = askedOf(zoned, clock);
  return 'zone' in where ? { ...asked, zone: where.zone } : { ...asked, unknown: where.unknown };
};

const keyOf = (named: NamedCategory | undefined): string => JSON.stringify([named]);

const isSame = (first: NamedCategory | undefined, second: NamedCategory | undefined): boolean => keyOf(first) === keyOf(second);

const namedCategory =
  ({ loadCategoryFinder }: NamedCategoryPorts) =>
  ({
    wake,
    query,
    choice,
    where = of(undefined),
    clock = of(SUNDAY_MIDNIGHT)
  }: NamedCategoryInputs): Observable<NamedCategory | undefined> =>
    combineLatest([finderOnWake(loadCategoryFinder, wake), query, choice, where.pipe(startWith(undefined)), clock]).pipe(
      map(([findCategory, ...asked]) => namedOf(findCategory, asked)),
      startWith(undefined),
      distinctUntilChanged(isSame),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export { finderOnWake, type LoadCategoryFinder, loadedOnWake, type NamedCategory, namedCategory };
