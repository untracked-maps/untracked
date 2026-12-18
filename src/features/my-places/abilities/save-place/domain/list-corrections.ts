import type { PlaceList, PlaceLists, SavedPlace } from '../../../domain/place-lists';

type PlaceCorrection = {
  readonly kind: 'corrected';
  readonly place: string;
  readonly name: string;
};

const renamedIn =
  ({ place, name }: PlaceCorrection) =>
  (saved: SavedPlace): SavedPlace =>
    saved.id === place ? { ...saved, name } : saved;

const corrected =
  (correction: PlaceCorrection) =>
  (lists: PlaceLists): PlaceLists =>
    lists.map((list): PlaceList => ({ ...list, places: list.places.map(renamedIn(correction)) }));

export { corrected, type PlaceCorrection };
