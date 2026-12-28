import { folded, isSpotShared, type SavedPlace } from './place-lists';

type Ranked = {
  readonly place: SavedPlace;
  readonly rank: number;
};

const rankedIn = (places: readonly SavedPlace[]): readonly Ranked[] => places.map((place, rank) => ({ place, rank }));

const firstRankIn = (places: readonly SavedPlace[]): ((place: SavedPlace) => number) => {
  const ranked = rankedIn(places);
  const byId = Map.groupBy(ranked, ({ place }) => place.id);
  const byName = Map.groupBy(ranked, ({ place }) => folded(place.name));
  return (place) => {
    const sameId = byId.get(place.id)?.at(0);
    const sameName = byName.get(folded(place.name))?.find(({ place: other }) => isSpotShared(other, place));
    return Math.min(sameId?.rank ?? Number.POSITIVE_INFINITY, sameName?.rank ?? Number.POSITIVE_INFINITY);
  };
};

const sameIn = (places: readonly SavedPlace[]): ((place: SavedPlace) => SavedPlace | undefined) => {
  const firstRank = firstRankIn(places);
  return (place) => places[firstRank(place)];
};

const heldIn = (places: readonly SavedPlace[]): ((place: SavedPlace) => boolean) => {
  const firstRank = firstRankIn(places);
  return (place) => Number.isFinite(firstRank(place));
};

const samePlacesOnce = <Place extends SavedPlace>(places: readonly Place[]): readonly Place[] => {
  const firstRank = firstRankIn(places);
  return places.filter((place, rank) => firstRank(place) === rank);
};

export { heldIn, sameIn, samePlacesOnce };
