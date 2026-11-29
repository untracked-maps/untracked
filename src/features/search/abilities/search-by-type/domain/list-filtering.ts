import { map, merge, type Observable, of, scan, shareReplay, startWith, withLatestFrom } from 'rxjs';
import type { CategoryKey } from './categories';
import type { TableFilter } from './list-filters';
import { type MomentChoice, type WallClock, type When, whenOf } from './moments';

type Filtering = {
  readonly when?: When;
  readonly active: readonly TableFilter[];
  readonly apartShown: boolean;
};

type Chosen = Filtering & {
  readonly category?: CategoryKey;
};

type FilteringInputs = {
  readonly moments?: Observable<MomentChoice | undefined>;
  readonly toggled?: Observable<TableFilter>;
  readonly apartShown?: Observable<boolean>;
  readonly clock?: Observable<WallClock>;
};

type Change = (chosen: Chosen) => Chosen;

const NO_FILTERING: Chosen = { active: [], apartShown: false };

const categoryChosen =
  (category: CategoryKey | undefined): Change =>
  ({ when }): Chosen => {
    if (category === undefined) {
      return NO_FILTERING;
    }
    return when === undefined ? { ...NO_FILTERING, category } : { ...NO_FILTERING, category, when };
  };

const momentChosen =
  (when: When | undefined): Change =>
  ({ category, active, apartShown }): Chosen => ({
    active,
    apartShown,
    ...(category === undefined ? {} : { category }),
    ...(when === undefined ? {} : { when })
  });

const toggledIn = (active: readonly TableFilter[], toggled: TableFilter): readonly TableFilter[] =>
  active.includes(toggled) ? active.filter((kept) => kept !== toggled) : [...active, toggled];

const filterToggled =
  (toggled: TableFilter): Change =>
  (chosen): Chosen => ({ ...chosen, active: toggledIn(chosen.active, toggled) });

const apartToggled =
  (shown: boolean): Change =>
  (chosen): Chosen => ({ ...chosen, apartShown: shown });

const filteringOf = (
  chosen$: Observable<CategoryKey | undefined>,
  { moments = of(), toggled = of(), apartShown = of(), clock = of() }: FilteringInputs
): Observable<Chosen> =>
  merge(
    chosen$.pipe(map(categoryChosen)),
    moments.pipe(
      withLatestFrom(clock),
      map(([choice, now]) => momentChosen(choice === undefined ? undefined : whenOf(choice, now)))
    ),
    toggled.pipe(map(filterToggled)),
    apartShown.pipe(map(apartToggled))
  ).pipe(
    scan((chosen, change) => change(chosen), NO_FILTERING),
    startWith(NO_FILTERING),
    shareReplay({ bufferSize: 1, refCount: true })
  );

export { type Chosen, type Filtering, type FilteringInputs, filteringOf };
