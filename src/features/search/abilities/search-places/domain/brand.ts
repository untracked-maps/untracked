import { kilometresBetween } from '../../../domain/distance';
import { type Found, isAddress } from '../../../domain/found';
import type { Place, PlaceKind } from '../../../domain/place';
import { normalised } from '../../../domain/text';

type BrandOf = (places: readonly Found[]) => string | undefined;

const KINDS_OF_NO_BRAND: readonly string[] = [
  'attraction',
  'garden',
  'hospital',
  'monument',
  'museum',
  'park',
  'place-of-worship',
  'station',
  'townhall'
] satisfies readonly PlaceKind[];

const FARTHEST_NEIGHBOURS_IN_KILOMETRES = 0.5;

const isBrandable = (found: Found): found is Place => !(isAddress(found) || KINDS_OF_NO_BRAND.includes(found.kind));

const countIn = (values: readonly string[], value: string): number => values.filter((other) => other === value).length;

const mostOf = (values: readonly string[]): string =>
  values.reduce((most, value) => (countIn(values, value) > countIn(values, most) ? value : most));

const standApart = (places: readonly Place[]): boolean =>
  places.some((place) =>
    places.some((other) => kilometresBetween(place.coordinates, other.coordinates) > FARTHEST_NEIGHBOURS_IN_KILOMETRES)
  );

const brandOf: BrandOf = (found) => {
  const [first] = found;
  if (first === undefined || !isBrandable(first)) {
    return;
  }
  const name = normalised(first.name);
  const branded = found.filter(isBrandable).filter((place) => normalised(place.name) === name);
  const kinds = branded.map(({ kind }) => kind);
  return countIn(kinds, mostOf(kinds)) > branded.length / 2 && standApart(branded)
    ? mostOf(branded.map((place) => place.name))
    : undefined;
};

export { brandOf };
