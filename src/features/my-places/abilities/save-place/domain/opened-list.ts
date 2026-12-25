import { type Coordinates, metresBetween, type PlaceList, type SavedPlace } from '../../../domain/place-lists';

type OpenedFrom = {
  readonly position?: Coordinates;
  readonly centre: Coordinates;
};

type PlaceAway = {
  readonly place: SavedPlace;
  readonly metres: number;
};

type OpenedList = {
  readonly list: PlaceList;
  readonly places: readonly PlaceAway[];
  readonly nearest: 'visitor' | 'centre';
};

const openedList = (list: PlaceList, { position, centre }: OpenedFrom): OpenedList => {
  const from = position ?? centre;
  const away = (place: SavedPlace): PlaceAway => ({ place, metres: metresBetween(from, place.coordinates) });
  return {
    list,
    places: list.places.map(away).toSorted((one, other) => one.metres - other.metres),
    nearest: position === undefined ? 'centre' : 'visitor'
  };
};

export { type OpenedFrom, type OpenedList, openedList };
