import type { CategoryKey } from '../../domain/categories';
import type { KindSearch } from '../../domain/search-by-type';

const categoryShownOf = (search: KindSearch): CategoryKey | undefined => ('category' in search ? search.category : undefined);

const categoryToggled = (shown: CategoryKey | undefined, pressed: CategoryKey): CategoryKey | undefined =>
  pressed === shown ? undefined : pressed;

export { categoryShownOf, categoryToggled };
