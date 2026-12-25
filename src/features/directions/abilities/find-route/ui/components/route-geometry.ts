import type { Coordinates } from '../../domain/trip';

type Points = readonly [Coordinates, ...Coordinates[]];

type Flat = { readonly x: number; readonly y: number };

type Pair = readonly [Coordinates, Coordinates];

const DEGREES_PER_HALF_TURN = 180;
const RADIANS_PER_DEGREE = Math.PI / DEGREES_PER_HALF_TURN;

const METRES_PER_DEGREE = 111_320;
const CORNER_CUT = 10;
const CURVE_PARTS = 4;
const CURVE_SHARES: readonly number[] = Array.from({ length: CURVE_PARTS + 1 }, (_, part) => part / CURVE_PARTS);

const flatOf =
  (latitude: number) =>
  ({ longitude, latitude: y }: Coordinates): Flat => ({ x: longitude * Math.cos(latitude * RADIANS_PER_DEGREE), y });

const between = (one: Coordinates, other: Coordinates, share: number): Coordinates => ({
  longitude: one.longitude + (other.longitude - one.longitude) * share,
  latitude: one.latitude + (other.latitude - one.latitude) * share
});

const pairsOf = (points: Points): readonly Pair[] =>
  points.flatMap((point, index) => {
    const next = points[index + 1];
    return next === undefined ? [] : [[point, next] as const];
  });

const shareOf = (part: number, whole: number): number => (whole === 0 ? 0 : Math.min(1, Math.max(0, part / whole)));

const apartFromStretch = (point: Flat, one: Flat, other: Flat): number => {
  const along = { x: other.x - one.x, y: other.y - one.y };
  const share = shareOf((point.x - one.x) * along.x + (point.y - one.y) * along.y, along.x * along.x + along.y * along.y);
  return Math.hypot(point.x - (one.x + along.x * share), point.y - (one.y + along.y * share));
};

const apartFromRoute = (point: Coordinates, route: Points): number => {
  const flat = flatOf(point.latitude);
  return Math.min(
    ...pairsOf(route).map(([one, other]) => apartFromStretch(flat(point), flat(one), flat(other))),
    apartFromStretch(flat(point), flat(route[0]), flat(route[0]))
  );
};

const totalOf = (stretches: readonly { readonly length: number }[]): number =>
  stretches.reduce((sum, { length }) => sum + length, 0);

const middleOf = (route: Points): Coordinates => {
  const flat = flatOf(route[0].latitude);
  const stretches = pairsOf(route).map(([one, other]) => ({
    one,
    other,
    length: Math.hypot(flat(other).x - flat(one).x, flat(other).y - flat(one).y)
  }));
  const half = totalOf(stretches) / 2;
  return stretches.reduce((at, { one, other, length }, index) => {
    const share = shareOf(half - totalOf(stretches.slice(0, index)), length);
    return {
      longitude: at.longitude + (other.longitude - one.longitude) * share,
      latitude: at.latitude + (other.latitude - one.latitude) * share
    };
  }, route[0]);
};

const cutTowards = (corner: Coordinates, other: Coordinates): Coordinates => {
  const flat = flatOf(corner.latitude);
  const degrees = Math.hypot(flat(other).x - flat(corner).x, flat(other).y - flat(corner).y);
  return between(corner, other, Math.min(1 / 2, CORNER_CUT / (degrees * METRES_PER_DEGREE)));
};

const curveAt = (before: Coordinates, corner: Coordinates, after: Coordinates): readonly Coordinates[] => {
  const start = cutTowards(corner, before);
  const end = cutTowards(corner, after);
  return CURVE_SHARES.map((share) => between(between(start, corner, share), between(corner, end, share), share));
};

const roundedCorners = (path: readonly Coordinates[]): readonly Coordinates[] =>
  path.flatMap((point, index) => {
    const before = path[index - 1];
    const after = path[index + 1];
    return before === undefined || after === undefined ? [point] : curveAt(before, point, after);
  });

export { apartFromRoute, between, middleOf, type Points, pairsOf, roundedCorners };
