import type { Directions } from '../../domain/find-route';
import type { Coordinates, Endpoint } from '../../domain/trip';
import { lengthText, nameOf } from './directions.presenter';
import { type GuidanceWords, NOW_UNDER_METRES, shownOf, wordedOf } from './guidance.presenter';
import { stopsText, walkInstructionOf } from './guidance-legs.presenter';
import { clockText } from './trip-time.presenter';

type SpokenWords = GuidanceWords & {
  readonly spokenIn: (distance: string, instruction: string) => string;
  readonly spokenNow: (instruction: string) => string;
  readonly spokenOff: () => string;
  readonly spokenArrived: (place: string) => string;
  readonly spokenBoard: (instruction: string, time: string) => string;
  readonly spokenAlight: (instruction: string, stops: string) => string;
};

type Spoken = { readonly started: number; readonly current: number; readonly sentence: string };

type Clock = { readonly locale: string; readonly timeZone: string };

type Shown = ReturnType<typeof shownOf>;

type Moment = { readonly off?: Coordinates | undefined; readonly arrived: boolean; readonly to: Endpoint };

const lowered = (text: string, locale: string): string => `${text.slice(0, 1).toLocaleLowerCase(locale)}${text.slice(1)}`;

const turnSentenceOf = (metres: number, instruction: string, words: SpokenWords, locale: string): string =>
  metres < NOW_UNDER_METRES
    ? words.spokenNow(instruction)
    : words.spokenIn(lengthText(metres, locale, 'long'), lowered(instruction, locale));

const sentenceOf = (shown: Shown, words: SpokenWords, clock: Clock): string => {
  if (shown.sign === 'board') {
    return words.spokenBoard(shown.instruction, clockText(shown.ride.departure, clock.locale, clock.timeZone));
  }
  if (shown.sign === 'alight') {
    return words.spokenAlight(shown.instruction, stopsText(shown.ride, words.legs));
  }
  if (shown.sign === 'walk') {
    return words.spokenNow(walkInstructionOf(shown, words.legs, words.position(), false));
  }
  return turnSentenceOf(shown.metres, shown.instruction, words, clock.locale);
};

const sentenceIn = ({ off, arrived, to }: Moment, shown: Shown, words: SpokenWords, clock: Clock): string => {
  if (off !== undefined) {
    return words.spokenOff();
  }
  return arrived ? words.spokenArrived(nameOf(to, words.position())) : sentenceOf(shown, words, clock);
};

const spokenOf = (directions: Directions, words: SpokenWords, clock: Clock): Spoken | undefined => {
  if (directions.kind !== 'routed' || directions.guidance?.kind !== 'guided') {
    return undefined;
  }
  const { route, current, arrival, arrived, off } = directions.guidance;
  const shown = shownOf(wordedOf(route, directions.trip, words), current);
  return {
    started: arrival.getTime(),
    current,
    sentence: sentenceIn({ off, arrived, to: directions.trip.to }, shown, words, clock)
  };
};

const sameSpoken = (before: Spoken | undefined, after: Spoken | undefined): boolean =>
  before?.started === after?.started && before?.current === after?.current && before?.sentence === after?.sentence;

export { type Spoken, type SpokenWords, sameSpoken, spokenOf };
