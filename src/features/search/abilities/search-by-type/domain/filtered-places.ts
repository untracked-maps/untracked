import type { Place } from '../../../domain/place';
import type { Filtering } from './list-filtering';
import { type Opening, offeredBy, sortedBy, type TableFilter } from './list-filters';
import { MOST_PLACES } from './nearest-of-category';

type Filters = Filtering & {
  readonly offered: readonly TableFilter[];
  readonly matching: number;
  readonly apart: readonly Place[];
  readonly apartCount: number;
};

const MOST_APART = 20;

const isFiltered = ({ when, active }: Filtering): boolean => when !== undefined || active.length > 0;

const filtersOf = (
  places: readonly Place[],
  filtering: Filtering,
  openings: ReadonlyMap<string, Opening> | undefined
): Filters & { readonly kept: readonly Place[] } => {
  const { kept, apart } = isFiltered(filtering) ? sortedBy(filtering.active, openings)(places) : { kept: places, apart: [] };
  const { when, active, apartShown } = filtering;
  return {
    ...(when === undefined ? {} : { when }),
    active,
    apartShown,
    kept: kept.slice(0, MOST_PLACES),
    offered: offeredBy(places, filtering.active),
    matching: kept.length,
    apart: filtering.apartShown ? apart.slice(0, MOST_APART) : [],
    apartCount: apart.length
  };
};

export { type Filters, filtersOf };
