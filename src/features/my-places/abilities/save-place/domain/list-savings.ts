import { noteKeptFrom, placesOf, withoutNote } from '../../../domain/notes';
import {
  FAVOURITES,
  holds,
  isNamed,
  LIST_COLOURS,
  LIST_PREFIX,
  type PlaceList,
  type PlaceLists,
  type SavedPlace,
  savedOf
} from '../../../domain/place-lists';
import { changedList, nameOf, withoutPlace } from './list-changes';
import { nextUseIn } from './lists-in-use';

type SavingTold = { readonly kind: 'saved'; readonly list: PlaceList } | { readonly kind: 'made' } | { readonly kind: 'left' };

type Edited = {
  readonly lists: PlaceLists;
  readonly told?: SavingTold;
};

const NEXT_LIST = 1;

const numberOf = ({ id }: PlaceList): number => (id === FAVOURITES ? 0 : Number(id.slice(LIST_PREFIX.length)));

const newList = (lists: PlaceLists, name: string): PlaceList => ({
  id: `${LIST_PREFIX}${Math.max(...lists.map(numberOf)) + NEXT_LIST}`,
  name,
  icon: 'star',
  colour: String(LIST_COLOURS[lists.length % LIST_COLOURS.length]),
  places: [],
  used: nextUseIn(lists)
});

const withPlace = (lists: PlaceLists, { openedOn: _, ...list }: PlaceList, place: SavedPlace, today: string): PlaceList => ({
  ...list,
  places: [noteKeptFrom(placesOf(lists))(withoutNote(savedOf(place))), ...list.places],
  used: nextUseIn(lists),
  addedOn: today
});

const touched = (lists: PlaceLists, list: PlaceList, place: SavedPlace, today: string): Edited => {
  if (!holds(place)(list)) {
    const saved = withPlace(lists, list, place, today);
    return { lists: changedList(lists, saved), told: { kind: 'saved', list: saved } };
  }
  const left = changedList(lists, withoutPlace(list, place));
  return left.some(holds(place)) ? { lists: left } : { lists: left, told: { kind: 'left' } };
};

const listNamed = (lists: PlaceLists, name: string, favouritesName: string): PlaceList =>
  lists.find(isNamed(name, favouritesName)) ?? newList(lists, name);

type Making = { readonly name: string; readonly place?: SavedPlace };

const made = (lists: PlaceLists, { name: typed, place }: Making, favouritesName: string, today: string): Edited => {
  const name = nameOf(typed);
  if (name === '') {
    return { lists };
  }
  const list = listNamed(lists, name, favouritesName);
  const isNew = !lists.includes(list);
  const all = isNew ? [...lists, list] : lists;
  if (place === undefined) {
    return isNew ? { lists: all, told: { kind: 'made' } } : { lists };
  }
  return holds(place)(list) ? { lists: all } : touched(all, list, place, today);
};

export { made, newList, type SavingTold, touched };
