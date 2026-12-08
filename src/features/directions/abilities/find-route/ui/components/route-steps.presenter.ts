import type { Directions } from '../../domain/find-route';
import type { Itinerary, Step } from '../../domain/itinerary';
import type { Trip } from '../../domain/trip';
import { lengthText, nameOf } from './directions.presenter';
import type { ChoiceWords } from './route-choice.presenter';
import { clockText } from './trip-time.presenter';

type StepLine = {
  readonly text: string;
  readonly distance: string | undefined;
};

type Place = { readonly locale: string; readonly timeZone: string };

const lineOf =
  (words: ChoiceWords, locale: string) =>
  ({ turn, distance }: Step): StepLine => ({ text: words.turns[turn](), distance: lengthText(distance, locale) });

const stepsIn = (route: Itinerary, from: number, to?: number): readonly Step[] =>
  route.legs.slice(from, to).flatMap((leg) => leg.steps ?? []);

const stopLines = (route: Itinerary, trip: Trip, words: ChoiceWords, { locale, timeZone }: Place): readonly StepLine[] =>
  route.stop === undefined || trip.via === undefined
    ? []
    : [
        { text: words.stopAt(nameOf(trip.via, words.position())), distance: undefined },
        { text: words.resumesAt(clockText(route.stop.resumes, locale, timeZone)), distance: undefined }
      ];

const stepsOf = (directions: Directions, words: ChoiceWords, place: Place): readonly StepLine[] => {
  const route = directions.kind === 'routed' ? directions.routes[directions.mode] : undefined;
  if (directions.kind === 'closed' || route === undefined || stepsIn(route, 0).length === 0) {
    return [];
  }
  const after = route.stop?.after;
  return [
    ...stepsIn(route, 0, after).map(lineOf(words, place.locale)),
    ...stopLines(route, directions.trip, words, place),
    ...(after === undefined ? [] : stepsIn(route, after).map(lineOf(words, place.locale))),
    { text: words.arrivalAt(nameOf(directions.trip.to, words.position())), distance: undefined }
  ];
};

export { type StepLine, stepsOf };
