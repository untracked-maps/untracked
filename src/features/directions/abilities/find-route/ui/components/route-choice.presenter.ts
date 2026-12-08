import type { Directions } from '../../domain/find-route';
import type { Step, Turn } from '../../domain/itinerary';
import type { Compared } from '../../domain/route-choice';
import { durationText, lengthText, nameOf, type Words } from './directions.presenter';
import type { RoutesOnMap } from './route-layers';

type ChoiceWords = Words & {
  readonly more: (minutes: number) => string;
  readonly fewer: (minutes: number) => string;
  readonly sameTimeLonger: (distance: string) => string;
  readonly sameTime: () => string;
  readonly bubbleMore: (minutes: number) => string;
  readonly bubbleLess: (minutes: number) => string;
  readonly bubbleSame: () => string;
  readonly choose: (duration: string, compared: string) => string;
  readonly turns: Readonly<Record<Turn, () => string>>;
  readonly arrivalAt: (destination: string) => string;
  readonly position: () => string;
};

type OtherRow = {
  readonly rank: number;
  readonly duration: string;
  readonly compared: string;
};

type StepLine = {
  readonly text: string;
  readonly distance: string | undefined;
};

const SHOWN_LONGER_FROM = 5;

const comparedText = (compared: Compared, words: ChoiceWords, locale: string): string => {
  switch (compared.kind) {
    case 'slower':
      return words.more(compared.minutes);
    case 'faster':
      return words.fewer(compared.minutes);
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

const routesOnMapOf = (directions: Directions): RoutesOnMap | undefined => {
  const chosen = directions.kind === 'routed' ? directions.routes[directions.mode] : undefined;
  return directions.kind !== 'routed' || chosen === undefined
    ? undefined
    : { chosen, others: directions.others.map(({ rank, route }) => ({ rank, route })) };
};

const sameRoutesOnMap = (before: RoutesOnMap | undefined, after: RoutesOnMap | undefined): boolean =>
  before?.chosen === after?.chosen &&
  before?.others.length === after?.others.length &&
  (before?.others ?? []).every((other, index) => other.route === after?.others[index]?.route);

const lineOf =
  (words: ChoiceWords, locale: string) =>
  ({ turn, distance }: Step): StepLine => ({ text: words.turns[turn](), distance: lengthText(distance, locale) });

const stepsOf = (directions: Directions, words: ChoiceWords, locale: string): readonly StepLine[] => {
  const route = directions.kind === 'routed' ? directions.routes[directions.mode] : undefined;
  const steps = route?.legs.flatMap((leg) => leg.steps ?? []) ?? [];
  return directions.kind === 'closed' || steps.length === 0
    ? []
    : [
        ...steps.map(lineOf(words, locale)),
        { text: words.arrivalAt(nameOf(directions.trip.to, words.position())), distance: undefined }
      ];
};

export { type ChoiceWords, comparedText, type OtherRow, othersOf, routesOnMapOf, type StepLine, sameRoutesOnMap, stepsOf };
