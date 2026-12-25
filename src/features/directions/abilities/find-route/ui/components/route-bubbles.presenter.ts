import { durationIn } from '../../../../ui/components/duration.presenter';
import type { Directions } from '../../domain/find-route';
import type { Compared } from '../../domain/route-choice';
import type { Coordinates } from '../../domain/trip';
import { durationText, pointsOf } from './directions.presenter';
import { type ChoiceWords, comparedText } from './route-choice.presenter';
import { apartFromRoute, between, middleOf, type Points, pairsOf } from './route-geometry';

type Candidate = { readonly at: Coordinates; readonly apart: number; readonly fromMiddle: number };

const APART_STEP = 1e-5;

const apartRounded = ({ apart }: Candidate): number => Math.round(apart / APART_STEP);

const byParting = (one: Candidate, other: Candidate): number =>
  apartRounded(other) - apartRounded(one) || one.fromMiddle - other.fromMiddle;

const partingOf = (route: Points, chosen: Points): Coordinates => {
  const points = pairsOf(route).flatMap(([one, other]) => [between(one, other, 1 / 2), other]);
  const middle = (points.length - 1) / 2;
  return points
    .map((at, index) => ({ at, apart: apartFromRoute(at, chosen), fromMiddle: Math.abs(index - middle) }))
    .reduce((best, candidate) => (byParting(candidate, best) < 0 ? candidate : best), {
      at: route[0],
      apart: -1,
      fromMiddle: Number.POSITIVE_INFINITY
    }).at;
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
      return words.bubbleMore(durationIn(compared.minutes, words));
    case 'faster':
      return words.bubbleLess(durationIn(compared.minutes, words));
    default:
      return words.bubbleSame();
  }
};

const bubblesOf = (directions: Directions, words: ChoiceWords, locale: string): readonly Bubble[] => {
  const chosen = directions.kind === 'routed' ? directions.routes[directions.mode] : undefined;
  if (
    directions.kind !== 'routed' ||
    chosen === undefined ||
    directions.mode === 'transit' ||
    directions.guidance?.kind === 'guided'
  ) {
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
