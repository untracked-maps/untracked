import { combineLatest, map, type Observable } from 'rxjs';
import { m } from '#i18n/messages';
import type { PlaceLists, SavedPlace } from '../../../../domain/place-lists';
import { findMyPlaces, type MyPlace } from '../../domain/show-my-places';

type SearchedPlace = SavedPlace & {
  readonly list: {
    readonly name: string;
    readonly icon: string;
    readonly colour: string;
  };
};

const listNamed = (lists: PlaceLists, listId: string): string =>
  lists.find(({ id }) => id === listId)?.name ?? m.save_place_favourites();

const searchedAs =
  (lists: PlaceLists) =>
  ({ listId, icon, colour, ...place }: MyPlace): SearchedPlace => ({
    ...place,
    list: { name: listNamed(lists, listId), icon, colour }
  });

const searchedPlaces = (lists$: Observable<PlaceLists>): Observable<readonly SearchedPlace[]> =>
  combineLatest([lists$, findMyPlaces(lists$)]).pipe(map(([lists, mine]) => mine.map(searchedAs(lists))));

export { type SearchedPlace, searchedPlaces };
