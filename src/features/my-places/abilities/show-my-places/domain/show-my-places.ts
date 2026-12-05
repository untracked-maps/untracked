import { combineLatest, map, type Observable } from 'rxjs';
import {
  FAVOURITES,
  isSamePlace,
  type ListIcon,
  type PlaceList,
  type PlaceLists,
  type SavedPlace
} from '../../../domain/place-lists';

type MyPlace = SavedPlace & {
  readonly listId: string;
  readonly icon: ListIcon;
  readonly colour: string;
};

type ShowMyPlacesInputs = {
  readonly lists: Observable<PlaceLists>;
  readonly shown: Observable<boolean>;
  readonly listed: Observable<readonly SavedPlace[] | undefined>;
};

const NEVER_USED = 0;

const precedenceOf = ({ id, used }: PlaceList): number => (id === FAVOURITES ? Number.POSITIVE_INFINITY : (used ?? NEVER_USED));

const byPrecedence = (one: PlaceList, other: PlaceList): number => precedenceOf(other) - precedenceOf(one);

const placesIn = ({ id, icon, colour, places }: PlaceList): readonly MyPlace[] =>
  places.map((place) => ({ ...place, listId: id, icon, colour }));

const isFirstOf = (place: MyPlace, index: number, all: readonly MyPlace[]): boolean =>
  all.findIndex(isSamePlace(place)) === index;

const isOnMap = ({ hidden }: PlaceList): boolean => hidden !== true;

const everyPlaceIn = (lists: PlaceLists): readonly MyPlace[] =>
  lists.toSorted(byPrecedence).flatMap(placesIn).filter(isFirstOf);

const myPlacesIn = (lists: PlaceLists): readonly MyPlace[] => everyPlaceIn(lists.filter(isOnMap));

const isListed =
  (listed: readonly SavedPlace[] | undefined) =>
  (place: MyPlace): boolean =>
    listed === undefined || listed.some(isSamePlace(place));

const showMyPlaces = ({ lists, shown, listed }: ShowMyPlacesInputs): Observable<readonly MyPlace[]> =>
  combineLatest([lists, shown, listed]).pipe(
    map(([all, isShown, inCategory]) => (isShown ? myPlacesIn(all).filter(isListed(inCategory)) : []))
  );

const findMyPlaces = (lists: Observable<PlaceLists>): Observable<readonly MyPlace[]> => lists.pipe(map(everyPlaceIn));

export { findMyPlaces, type MyPlace, showMyPlaces };
