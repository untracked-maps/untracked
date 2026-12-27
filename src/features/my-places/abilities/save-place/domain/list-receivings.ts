import { noteKeptFrom, placesOf, withoutNote } from '../../../domain/notes';
import { isNamed, type PlaceList, type PlaceLists, type SharedList, savedOf } from '../../../domain/place-lists';
import { heldIn } from '../../../domain/same-places';
import { changedList, nameOf } from './list-changes';
import { newList } from './list-savings';
import { nextUseIn } from './lists-in-use';

type ReceivingTold = { readonly kind: 'received'; readonly list: PlaceList };

type Received = {
  readonly lists: PlaceLists;
  readonly told: ReceivingTold;
};

type Receiving = {
  readonly favouritesName: string;
  readonly sharedName: (name: string) => string;
  readonly today: string;
};

const LONGEST_NAME = 40;

const apartName = (name: string, sharedName: Receiving['sharedName']): string => {
  const excess = sharedName(name).length - LONGEST_NAME;
  return sharedName(excess > 0 ? name.slice(0, -excess).trim() : name);
};

const withPlaces = (lists: PlaceLists, list: PlaceList, shared: SharedList, today: string): PlaceList => {
  const isHeld = heldIn(list.places);
  const missing = shared.places
    .filter((place) => !isHeld(place))
    .map(savedOf)
    .map(withoutNote)
    .map(noteKeptFrom(placesOf(lists)));
  return { ...list, places: [...missing, ...list.places], used: nextUseIn(lists), addedOn: today };
};

const receivedIn = (lists: PlaceLists, list: PlaceList, shared: SharedList, today: string): Received => {
  const after = withPlaces(lists, list, shared, today);
  return { lists: changedList(lists, after), told: { kind: 'received', list: after } };
};

const receivedApart = (lists: PlaceLists, name: string, shared: SharedList, today: string): Received => {
  const after = withPlaces(lists, { ...newList(lists, name), icon: shared.icon, colour: shared.colour }, shared, today);
  return { lists: [...lists, after], told: { kind: 'received', list: after } };
};

const received = (lists: PlaceLists, shared: SharedList, { favouritesName, sharedName, today }: Receiving): Received => {
  const name = nameOf(shared.name);
  if (!lists.some(isNamed(name, favouritesName))) {
    return receivedApart(lists, name, shared, today);
  }
  const apart = apartName(name, sharedName);
  const list = lists.find(isNamed(apart, favouritesName));
  return list === undefined ? receivedApart(lists, apart, shared, today) : receivedIn(lists, list, shared, today);
};

export { type ReceivingTold, received };
