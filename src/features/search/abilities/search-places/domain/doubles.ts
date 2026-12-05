import { kilometresBetween } from '../../../domain/distance';
import type { Found } from '../../../domain/found';
import { normalised } from '../../../domain/text';

type Spotted = Pick<Found, 'id' | 'name' | 'coordinates'>;

const SAME_SPOT_IN_METRES = 250;

const METRES_PER_KILOMETRE = 1000;

const isSameAs =
  (known: Spotted) =>
  (other: Spotted): boolean =>
    known.id === other.id ||
    (normalised(known.name) === normalised(other.name) &&
      Math.round(kilometresBetween(known.coordinates, other.coordinates) * METRES_PER_KILOMETRE) < SAME_SPOT_IN_METRES);

const isDouble =
  (known: readonly Spotted[]) =>
  (other: Spotted): boolean =>
    known.some((one) => isSameAs(one)(other));

export { isDouble, isSameAs };
