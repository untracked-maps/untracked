import type { Directions } from '../../domain/find-route';
import type { Compared } from '../../domain/route-choice';
import type { Coordinates } from '../../domain/trip';
import { durationText, pointsOf } from './directions.presenter';
import { type ChoiceWords, comparedText } from './route-choice.presenter';

type Points = readonly [Coordinates, ...Coordinates[]];

type Flat = { readonly x: number; readonly y: number };

type Candidate = { readonly at: Coordinates; readonly apart: number; readonly fromMiddle: number };

const DEGREES_PER_HALF_TURN = 180;
const RADIANS_PER_DEGREE = Math.PI / DEGREES_PER_HALF_TURN;
const SAME_APART = 1e-9;

const flatOf =
  (latitude: number) =>
  ({ longitude, latitude: y }: Coordinates): Flat => ({ x: longitude * Math.cos(latitude * RADIANS_PER_DEGREE), y });

const between = (one: Coordinates, other: Coordinates, share: number): Coordinates => ({
  longitude: one.longitude + (other.longitude - one.longitude) * share,
  latitude: one.latitude + (other.latitude - one.latitude) * share
});

type Pair = readonly [Coordinates, Coordinates];

const pairsOf = ([first, ...others]: Points): readonly Pair[] =>
  others.reduce<{ readonly pairs: readonly Pair[]; readonly previous: Coordinates }>(
    ({ pairs, previous }, point) => ({ pairs: [...pairs, [previous, point]], previous: point }),
    { pairs: [], previous: first }
  ).pairs;

const apartFromStretch = (point: Flat, one: Flat, other: Flat): number => {
  const along = { x: other.x - one.x, y: other.y - one.y };
  const squared = along.x * along.x + along.y * along.y;
  const share =
    squared === 0 ? 0 : Math.min(1, Math.max(0, ((point.x - one.x) * along.x + (point.y - one.y) * along.y) / squared));
  return Math.hypot(point.x - (one.x + along.x * share), point.y - (one.y + along.y * share));
};

const apartFromRoute = (point: Coordinates, route: Points): number => {
  const flat = flatOf(point.latitude);
  return Math.min(
    ...pairsOf(route).map(([one, other]) => apartFromStretch(flat(point), flat(one), flat(other))),
    apartFromStretch(flat(point), flat(route[0]), flat(route[0]))
  );
};

type Walked = { readonly at: Coordinates; readonly before: number; readonly found: boolean };

const middleOf = (route: Points): Coordinates => {
  const flat = flatOf(route[0].latitude);
  const stretches = pairsOf(route).map(([one, other]) => ({
    one,
    other,
    length: apartFromStretch(flat(one), flat(other), flat(other))
  }));
  const half = stretches.reduce((sum, { length }) => sum + length, 0) / 2;
  return stretches.reduce<Walked>(
    (walked, { one, other, length }) =>
      !walked.found && walked.before + length >= half
        ? { at: between(one, other, length === 0 ? 0 : (half - walked.before) / length), before: walked.before, found: true }
        : { at: walked.at, before: walked.before + length, found: walked.found },
    { at: route[0], before: 0, found: false }
  ).at;
};

const better = (best: Candidate, candidate: Candidate): Candidate => {
  if (Math.abs(candidate.apart - best.apart) <= SAME_APART) {
    return candidate.fromMiddle < best.fromMiddle ? candidate : best;
  }
  return candidate.apart > best.apart ? candidate : best;
};

const partingOf = (route: Points, chosen: Points): Coordinates => {
  const points = pairsOf(route).flatMap(([one, other]) => [between(one, other, 1 / 2), other]);
  const middle = (points.length - 1) / 2;
  return points
    .map((at, index) => ({ at, apart: apartFromRoute(at, chosen), fromMiddle: Math.abs(index - middle) }))
    .reduce(better, { at: route[0], apart: -1, fromMiddle: Number.POSITIVE_INFINITY }).at;
};

type Bubble = {
  readonly rank: number | undefined;
  readonly text: string;
  readonly label: string;
  readonly at: Coordinates;
};

const bubbleText = (compared: Compared, words: ChoiceWords): string => {
  switch (compared.kind) {
    case 'slower':
      return words.bubbleMore(compared.minutes);
    case 'faster':
      return words.bubbleLess(compared.minutes);
    default:
      return words.bubbleSame();
  }
};

const bubblesOf = (directions: Directions, words: ChoiceWords, locale: string): readonly Bubble[] => {
  const chosen = directions.kind === 'routed' ? directions.routes[directions.mode] : undefined;
  if (directions.kind !== 'routed' || chosen === undefined) {
    return [];
  }
  const chosenPoints = pointsOf(chosen);
  return [
    { rank: undefined, text: durationText(chosen, words), label: '', at: middleOf(chosenPoints) },
    ...directions.others.map(({ rank, route, compared }) => ({
      rank,
      text: bubbleText(compared, words),
      label: words.choose(durationText(route, words), comparedText(compared, words, locale)),
      at: partingOf(pointsOf(route), chosenPoints)
    }))
  ];
};

export { type Bubble, bubblesOf };
