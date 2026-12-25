import { durationIn } from '../../../../ui/components/duration.presenter';
import type { Directions } from '../../domain/find-route';
import type { Turn } from '../../domain/itinerary';
import type { Compared } from '../../domain/route-choice';
import { durationText, lengthText, type Words } from './directions.presenter';
import { routeAheadOf } from './route-ahead';
import type { RoutesOnMap } from './route-layers';

type ChoiceWords = Words & {
  readonly more: (duration: string) => string;
  readonly fewer: (duration: string) => string;
  readonly sameTimeLonger: (distance: string) => string;
  readonly sameTime: () => string;
  readonly bubbleMore: (duration: string) => string;
  readonly bubbleLess: (duration: string) => string;
  readonly bubbleSame: () => string;
  readonly choose: (duration: string, compared: string) => string;
  readonly turns: Readonly<Record<Turn, () => string>>;
  readonly arrivalAt: (destination: string) => string;
  readonly stopAt: (stop: string) => string;
  readonly resumesAt: (time: string) => string;
  readonly position: () => string;
};

type OtherRow = {
  readonly rank: number;
  readonly duration: string;
  readonly compared: string;
};

const SHOWN_LONGER_FROM = 5;

const comparedText = (compared: Compared, words: ChoiceWords, locale: string): string => {
  switch (compared.kind) {
    case 'slower':
      return words.more(durationIn(compared.minutes, words));
    case 'faster':
      return words.fewer(durationIn(compared.minutes, words));
    default:
      return compared.longer >= SHOWN_LONGER_FROM
        ? words.sameTimeLonger(lengthText(compared.longer, locale))
        : words.sameTime();
  }
};

const othersOf = (directions: Directions, words: ChoiceWords, locale: string): readonly OtherRow[] =>
  directions.kind === 'routed'
    ? directions.others.map(({ rank, route, compared }) => ({
        rank,
        duration: durationText(route, words),
        compared: comparedText(compared, words, locale)
      }))
    : [];

type RoutedDirections = Extract<Directions, { readonly kind: 'routed' }>;

const chosenOnMap = ({ guidance, trip, routes, mode }: RoutedDirections): Pick<RoutesOnMap, 'chosen' | 'whole'> | undefined => {
  if (guidance?.kind !== 'guided') {
    const chosen = routes[mode];
    return chosen === undefined ? undefined : { chosen };
  }
  return guidance.arrived ? undefined : { chosen: routeAheadOf(guidance.route, trip, guidance.current), whole: guidance.route };
};

const routesOnMapOf = (directions: Directions): RoutesOnMap | undefined => {
  const chosen = directions.kind === 'routed' ? chosenOnMap(directions) : undefined;
  return directions.kind !== 'routed' || chosen === undefined
    ? undefined
    : {
        ...chosen,
        others: directions.guidance?.kind === 'guided' ? [] : directions.others.map(({ rank, route }) => ({ rank, route })),
        ...(directions.step === undefined ? {} : { step: directions.step })
      };
};

const sameRoutesOnMap = (before: RoutesOnMap | undefined, after: RoutesOnMap | undefined): boolean =>
  before?.chosen === after?.chosen &&
  before?.step === after?.step &&
  before?.others.length === after?.others.length &&
  (before?.others ?? []).every((other, index) => other.route === after?.others[index]?.route);

export { type ChoiceWords, comparedText, type OtherRow, othersOf, routesOnMapOf, sameRoutesOnMap };
