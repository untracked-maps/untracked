import {
  FAVOURITES,
  holds,
  isNamed,
  isSamePlace,
  LIST_COLOURS,
  LIST_ICONS,
  type ListIcon,
  type PlaceList,
  type PlaceLists,
  type SavedPlace
} from '../../../domain/place-lists';
import { nextUseIn } from './lists-in-use';

type ListChange =
  | { readonly kind: 'opened'; readonly list: string }
  | { readonly kind: 'renamed'; readonly list: string; readonly name: string }
  | { readonly kind: 'restyled'; readonly list: string; readonly icon: string; readonly colour: string }
  | { readonly kind: 'hidden'; readonly list: string; readonly hidden: boolean };

type ListRemoval =
  | { readonly kind: 'takenOut'; readonly list: string; readonly place: SavedPlace }
  | { readonly kind: 'deleted'; readonly list: string };

type RemovalTold =
  | { readonly kind: 'left' }
  | { readonly kind: 'takenOut'; readonly list: PlaceList; readonly place: SavedPlace }
  | { readonly kind: 'deleted'; readonly list: PlaceList };

type ChangeTold = { readonly kind: 'hidden' | 'shown'; readonly list: PlaceList };

type Removed = {
  readonly lists: PlaceLists;
  readonly told?: RemovalTold;
};

type Changed = {
  readonly lists: PlaceLists;
  readonly told?: ChangeTold;
};

type Changing = {
  readonly favouritesName: string;
  readonly today: string;
};

const LONGEST_NAME = 40;

const ICONS: ReadonlySet<string> = new Set(LIST_ICONS);

const COLOURS: ReadonlySet<string> = new Set(LIST_COLOURS);

const nameOf = (name: string): string => name.trim().slice(0, LONGEST_NAME).trim();

const isIcon = (icon: string): icon is ListIcon => ICONS.has(icon);

const changedList = (lists: PlaceLists, after: PlaceList): PlaceLists =>
  lists.map((list) => (list.id === after.id ? after : list));

const withoutPlace = (list: PlaceList, place: SavedPlace): PlaceList => ({
  ...list,
  places: list.places.filter((saved) => !isSamePlace(place)(saved))
});

const renamed = (lists: PlaceLists, list: PlaceList, typed: string, favouritesName: string): PlaceList => {
  const name = nameOf(typed);
  const isTaken = lists.some((other) => other.id !== list.id && isNamed(name, favouritesName)(other));
  return list.id === FAVOURITES || name === '' || isTaken ? list : { ...list, name };
};

const restyled = (list: PlaceList, icon: string, colour: string): PlaceList =>
  isIcon(icon) && COLOURS.has(colour) ? { ...list, icon, colour } : list;

const withHidden = ({ hidden: _, ...list }: PlaceList, hidden: boolean): PlaceList => (hidden ? { ...list, hidden } : list);

const changeOf = (lists: PlaceLists, list: PlaceList, change: ListChange, { favouritesName, today }: Changing): PlaceList => {
  if (change.kind === 'opened') {
    return { ...list, used: nextUseIn(lists), openedOn: today };
  }
  if (change.kind === 'renamed') {
    return renamed(lists, list, change.name, favouritesName);
  }
  return change.kind === 'restyled' ? restyled(list, change.icon, change.colour) : withHidden(list, change.hidden);
};

const changed =
  (change: ListChange, changing: Changing) =>
  (lists: PlaceLists): Changed => {
    const list = lists.find(({ id }) => id === change.list);
    if (list === undefined) {
      return { lists };
    }
    const after = changeOf(lists, list, change, changing);
    const all = changedList(lists, after);
    return change.kind === 'hidden'
      ? { lists: all, told: { kind: change.hidden ? 'hidden' : 'shown', list: after } }
      : { lists: all };
  };

const takenOut = (lists: PlaceLists, list: PlaceList, place: SavedPlace): Removed => {
  if (!holds(place)(list)) {
    return { lists };
  }
  const left = changedList(lists, withoutPlace(list, place));
  return { lists: left, told: left.some(holds(place)) ? { kind: 'takenOut', list, place } : { kind: 'left' } };
};

const removed = (lists: PlaceLists, removal: ListRemoval): Removed => {
  const list = lists.find(({ id }) => id === removal.list);
  if (list === undefined) {
    return { lists };
  }
  if (removal.kind === 'takenOut') {
    return takenOut(lists, list, removal.place);
  }
  return list.id === FAVOURITES
    ? { lists }
    : { lists: lists.filter(({ id }) => id !== list.id), told: { kind: 'deleted', list } };
};

export {
  type ChangeTold,
  changed,
  changedList,
  type ListChange,
  type ListRemoval,
  nameOf,
  type RemovalTold,
  removed,
  withoutPlace
};
