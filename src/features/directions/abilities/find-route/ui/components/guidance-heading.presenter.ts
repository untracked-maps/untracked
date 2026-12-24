import type { Coordinates } from '../../domain/trip';

type Way = { readonly from: Coordinates; readonly at: Coordinates };

const DEGREES_PER_HALF_TURN = 180;

const headingOf = ({ from, at }: Way): number =>
  (Math.atan2(
    (at.longitude - from.longitude) * Math.cos((from.latitude * Math.PI) / DEGREES_PER_HALF_TURN),
    at.latitude - from.latitude
  ) *
    DEGREES_PER_HALF_TURN) /
  Math.PI;

const moves = ({ from, at }: Way): boolean => from.longitude !== at.longitude || from.latitude !== at.latitude;

const headingAt = (ways: readonly Way[], shown: Way): number =>
  headingOf(ways.slice(ways.indexOf(shown)).find(moves) ?? ways.findLast(moves) ?? shown);

export { headingAt };
