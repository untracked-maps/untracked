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

const mostOf = (values: readonly string[]): readonly [string, number] =>
  values.reduce<readonly [string, number]>(
    (most, value) => {
      const count = values.filter((other) => other === value).length;
      return count > most[1] ? [value, count] : most;
    },
    ['', 0]
  );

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
  const [, sameKind] = mostOf(branded.map(({ kind }) => kind));
  return sameKind > branded.length / 2 && standApart(branded) ? mostOf(branded.map((place) => place.name))[0] : undefined;
};

export { brandOf };
