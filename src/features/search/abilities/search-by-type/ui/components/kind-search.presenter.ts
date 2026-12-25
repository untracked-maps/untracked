import { distanceText } from '#libraries/distance-text/distance-text';
import type { CategoryChoice, CategoryKey, ListKey } from '../../../../domain/categories';
import { kilometresBetween } from '../../../../domain/distance';
import type { Place } from '../../../../domain/place';
import { nameIn } from '../../../../ui/components/category-names.presenter';
import type { KindSearch } from '../../domain/search-by-type';

const METRES_PER_KILOMETRE = 1000;

const categoryShownOf = (search: KindSearch): ListKey | undefined => ('category' in search ? search.category : undefined);

const categoryToggled = (shown: ListKey | undefined, pressed: CategoryKey): CategoryKey | undefined =>
  pressed === shown ? undefined : pressed;

const distanceOf = (search: KindSearch, place: Place, locale: string): string | undefined =>
  search.status === 'found' && search.position !== undefined
    ? distanceText(kilometresBetween(search.position, place.coordinates) * METRES_PER_KILOMETRE, locale)
    : undefined;

const addableIn = (choice: CategoryChoice, category: ListKey): boolean =>
  choice.some((customised) => customised.category === category && customised.hidden === true);

const titleOf = (search: KindSearch, choice: CategoryChoice): string => {
  if (search.status === 'found' && search.name !== undefined) {
    return search.name;
  }
  return 'category' in search && search.category !== 'named' ? nameIn(choice)(search.category) : '';
};

const dishOf = (search: KindSearch): string | undefined => ('dish' in search ? search.dish : undefined);

const timetableOf = (search: KindSearch, place: Place): boolean | undefined =>
  search.status === 'found' && search.timetabled !== undefined ? search.timetabled.includes(place.id) : undefined;

export { addableIn, categoryShownOf, categoryToggled, dishOf, distanceOf, timetableOf, titleOf };
