import type { Coordinates } from '../../domain/trip';

type Points = readonly [Coordinates, ...Coordinates[]];

type Flat = { readonly x: number; readonly y: number };

type Pair = readonly [Coordinates, Coordinates];

const DEGREES_PER_HALF_TURN = 180;
const RADIANS_PER_DEGREE = Math.PI / DEGREES_PER_HALF_TURN;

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

export { apartFromRoute, between, middleOf, type Points, pairsOf };
