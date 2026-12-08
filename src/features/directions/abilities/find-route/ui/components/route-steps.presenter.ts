import type { Directions } from '../../domain/find-route';
import type { Step } from '../../domain/itinerary';
import { lengthText, nameOf } from './directions.presenter';
import type { ChoiceWords } from './route-choice.presenter';

type StepLine = {
  readonly text: string;
  readonly distance: string | undefined;
};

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

export { type StepLine, stepsOf };
