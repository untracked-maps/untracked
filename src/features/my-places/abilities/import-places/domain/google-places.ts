import { type Coordinates, folded, isSamePlace, type SavedPlace } from '../../../domain/place-lists';

type GooglePlace =
  | { readonly name: string; readonly coordinates?: Coordinates; readonly noted?: true }
  | { readonly name?: undefined; readonly coordinates: Coordinates; readonly noted?: true };

type Placed = { readonly kind: 'found'; readonly place: SavedPlace } | { readonly kind: 'not found'; readonly name: string };

const DECIMALS = 5;

const rounded = (degrees: number): number => Number(degrees.toFixed(DECIMALS));

const positionName = ({ latitude, longitude }: Coordinates): string => `${rounded(latitude)}, ${rounded(longitude)}`;

const atPosition = (name: string | undefined, coordinates: Coordinates): SavedPlace => {
  const named = name ?? positionName(coordinates);
  return { id: `google:${named}@${coordinates.latitude},${coordinates.longitude}`, name: named, coordinates };
};

const byName = (name: string, known: readonly SavedPlace[]): Placed => {
  const [only, ...others] = known.filter((place) => folded(place.name) === folded(name));
  return only === undefined || others.length > 0 ? { kind: 'not found', name } : { kind: 'found', place: only };
};

const placedIn =
  (known: readonly SavedPlace[]) =>
  (place: GooglePlace): Placed => {
    if (place.name === undefined) {
      return { kind: 'found', place: atPosition(undefined, place.coordinates) };
    }
    return place.coordinates === undefined
      ? byName(place.name, known)
      : { kind: 'found', place: atPosition(place.name, place.coordinates) };
  };

const isFirst = (place: SavedPlace, index: number, places: readonly SavedPlace[]): boolean =>
  places.findIndex(isSamePlace(place)) === index;

const foundIn = (placed: readonly Placed[]): readonly SavedPlace[] =>
  placed.flatMap((one) => (one.kind === 'found' ? [one.place] : [])).filter(isFirst);

const notFoundIn = (placed: readonly Placed[]): readonly string[] =>
  placed.flatMap((one) => (one.kind === 'not found' ? [one.name] : []));

export { foundIn, type GooglePlace, notFoundIn, type Placed, placedIn };
