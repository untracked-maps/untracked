import { map, merge, type Observable, of, scan, shareReplay, startWith, withLatestFrom } from 'rxjs';
import type { ListKey } from '../../../domain/categories';
import { type AskedCategory, keyOf, type ListChoice } from './list-choice';
import type { TableFilter } from './list-filters';
import { type MomentChoice, type WallClock, type When, whenOf } from './moments';

type Filtering = {
  readonly when: When | undefined;
  readonly active: readonly TableFilter[];
  readonly apartShown: boolean;
};

type Chosen = Filtering & {
  readonly category: ListKey | undefined;
};

type FilteringInputs = {
  readonly moments?: Observable<MomentChoice | undefined>;
  readonly toggled?: Observable<TableFilter>;
  readonly apartShown?: Observable<boolean>;
  readonly clock?: Observable<WallClock>;
};

type Change = (chosen: Chosen) => Chosen;

const NO_FILTERING: Chosen = { when: undefined, active: [], apartShown: false, category: undefined };

const categoryChosen =
  (choice: ListChoice | undefined): Change =>
  ({ when }): Chosen => {
    const category = keyOf(choice);
    if (category === undefined) {
      return NO_FILTERING;
    }
    const asked: Partial<AskedCategory> = typeof choice === 'object' && 'category' in choice ? choice : {};
    return { ...NO_FILTERING, category, when: asked.when ?? when, active: asked.active ?? [] };
  };

const momentChosen =
  (when: When | undefined): Change =>
  (chosen): Chosen => ({ ...chosen, when });

const toggledIn = (active: readonly TableFilter[], toggled: TableFilter): readonly TableFilter[] =>
  active.includes(toggled) ? active.filter((kept) => kept !== toggled) : [...active, toggled];

const filterToggled =
  (toggled: TableFilter): Change =>
  (chosen): Chosen => ({ ...chosen, active: toggledIn(chosen.active, toggled) });

const apartToggled =
  (shown: boolean): Change =>
  (chosen): Chosen => ({ ...chosen, apartShown: shown });

const filteringOf = (
  chosen$: Observable<ListChoice | undefined>,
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
