import { type Coordinates, metresBetween, type PlaceList, type SavedPlace } from '../../../domain/place-lists';

type OpenedFrom = {
  readonly position?: Coordinates;
  readonly centre: Coordinates;
};

type OpenedList = {
  readonly list: PlaceList;
  readonly places: readonly SavedPlace[];
  readonly nearest: 'visitor' | 'centre';
};

const openedList = (list: PlaceList, { position, centre }: OpenedFrom): OpenedList => {
  const from = position ?? centre;
  const away = ({ coordinates }: SavedPlace): number => metresBetween(from, coordinates);
  return {
    list,
    places: list.places.toSorted((one, other) => away(one) - away(other)),
    nearest: position === undefined ? 'centre' : 'visitor'
  };
};

export { type OpenedFrom, type OpenedList, openedList };
