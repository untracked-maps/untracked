import { FAVOURITES, isNamed, type PlaceList, type PlaceLists, type SavedPlace, savedOf } from '../../../domain/place-lists';
import { heldIn, samePlacesOnce } from '../../../domain/same-places';
import type { TransferredList } from '../../../domain/transfer';
import { changedList, nameOf } from './list-changes';
import { newList } from './list-savings';
import { nextUseIn } from './lists-in-use';

type TransferTold = { readonly kind: 'transferred'; readonly places: number; readonly updated: boolean };

type Transferred = {
  readonly lists: PlaceLists;
  readonly told: TransferTold;
};

type Transferring = {
  readonly favouritesName: string;
  readonly today: string;
};

const targetOf = (lists: PlaceLists, sent: TransferredList, favouritesName: string): PlaceList | undefined =>
  sent.favourites === true ? lists.find(({ id }) => id === FAVOURITES) : lists.find(isNamed(nameOf(sent.name), favouritesName));

const filled = (lists: PlaceLists, list: PlaceList, places: readonly SavedPlace[], today: string): PlaceList => ({
  ...list,
  places: [...places.map(savedOf), ...list.places],
  used: nextUseIn(lists),
  ...(places.length === 0 ? {} : { addedOn: today })
});

const joined =
  ({ favouritesName, today }: Transferring) =>
  (lists: PlaceLists, sent: TransferredList): PlaceLists => {
    const target = targetOf(lists, sent, favouritesName);
    if (target === undefined) {
      const made = { ...newList(lists, nameOf(sent.name)), icon: sent.icon, colour: sent.colour };
      return [...lists, filled(lists, made, sent.places, today)];
    }
    const isHeld = heldIn(target.places);
    const missing = sent.places.filter((place) => !isHeld(place));
    return missing.length === 0 ? lists : changedList(lists, filled(lists, target, missing, today));
  };

const placesOf = (lists: readonly Pick<PlaceList, 'places'>[]): readonly SavedPlace[] => lists.flatMap(({ places }) => places);

const newPlacesIn = (lists: PlaceLists, sent: readonly TransferredList[]): number => {
  const isHeld = heldIn(placesOf(lists));
  return samePlacesOnce(placesOf(sent).filter((place) => !isHeld(place))).length;
};

const transferred = (
  lists: PlaceLists,
  sent: readonly TransferredList[],
  shortcuts: boolean,
  transferring: Transferring
): Transferred => {
  const after = sent.reduce(joined(transferring), lists);
  return {
    lists: after,
    told: { kind: 'transferred', places: newPlacesIn(lists, sent), updated: shortcuts || after !== lists }
  };
};

export { type TransferTold, transferred };
