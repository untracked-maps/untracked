import { withNote } from '../../../domain/notes';
import { holds, isSamePlace, type PlaceLists, type SavedPlace } from '../../../domain/place-lists';

type PlaceNoting = {
  readonly kind: 'noted';
  readonly place: SavedPlace;
  readonly note: string;
};

const noted =
  ({ place, note }: PlaceNoting) =>
  (lists: PlaceLists): PlaceLists => {
    const isNoted = isSamePlace(place);
    return lists.map((list) =>
      holds(place)(list)
        ? { ...list, places: list.places.map((saved) => (isNoted(saved) ? withNote(saved, note) : saved)) }
        : list
    );
  };

export { noted, type PlaceNoting };
