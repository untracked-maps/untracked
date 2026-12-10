import type { Coordinates } from '../../domain/trip';

const SEED_SCALE = 100_000;
const LONGITUDE_WEIGHT = 7919;
const LATITUDE_WEIGHT = 104_729;
const SEED_PRIME = 1_000_003;

const seedOf = ({ longitude, latitude }: Coordinates): number =>
  Math.abs(Math.round(longitude * SEED_SCALE) * LONGITUDE_WEIGHT + Math.round(latitude * SEED_SCALE) * LATITUDE_WEIGHT) %
  SEED_PRIME;

const pickedAt = (names: readonly string[], rank: number): string => {
  const at = rank % names.length;
  return String(names.slice(at, at + 1));
};

export { pickedAt, seedOf };
