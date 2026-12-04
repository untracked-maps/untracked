import { isSamePlace, type PlaceList, type PlaceLists, type SavedPlace } from '../../../domain/place-lists';

const LONGEST_NAME = 40;

const nameOf = (name: string): string => name.trim().slice(0, LONGEST_NAME).trim();

const changedList = (lists: PlaceLists, after: PlaceList): PlaceLists =>
  lists.map((list) => (list.id === after.id ? after : list));

const withoutPlace = (list: PlaceList, place: SavedPlace): PlaceList => ({
  ...list,
  places: list.places.filter((saved) => !isSamePlace(place)(saved))
});

export { changedList, nameOf, withoutPlace };
