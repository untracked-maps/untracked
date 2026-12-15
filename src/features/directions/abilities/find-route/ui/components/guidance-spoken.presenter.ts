import type { Directions } from '../../domain/find-route';
import { lengthText } from './directions.presenter';
import { type GuidanceWords, NOW_UNDER_METRES, shownOf, wordedOf } from './guidance.presenter';

type SpokenWords = GuidanceWords & {
  readonly spokenIn: (distance: string, instruction: string) => string;
  readonly spokenNow: (instruction: string) => string;
  readonly spokenOff: () => string;
};

type Spoken = { readonly started: number; readonly current: number; readonly sentence: string };

const lowered = (text: string, locale: string): string => `${text.slice(0, 1).toLocaleLowerCase(locale)}${text.slice(1)}`;

type Said = { readonly metres: number; readonly instruction: string };

const sentenceOf = ({ metres, instruction }: Said, words: SpokenWords, locale: string): string =>
  metres < NOW_UNDER_METRES
    ? words.spokenNow(instruction)
    : words.spokenIn(lengthText(metres, locale, 'long'), lowered(instruction, locale));

const spokenOf = (directions: Directions, words: SpokenWords, locale: string): Spoken | undefined => {
  if (directions.kind !== 'routed' || directions.guidance?.kind !== 'guided') {
    return undefined;
  }
  const { route, current, arrival, arrived, off } = directions.guidance;
  const { metres, instruction } = shownOf(wordedOf(route, directions.trip, words), current);
  return {
    started: arrival.getTime(),
    current,
    sentence: off === undefined ? sentenceOf({ metres: arrived ? 0 : metres, instruction }, words, locale) : words.spokenOff()
  };
};

const sameSpoken = (before: Spoken | undefined, after: Spoken | undefined): boolean =>
  before?.started === after?.started && before?.current === after?.current && before?.sentence === after?.sentence;

export { type Spoken, type SpokenWords, sameSpoken, spokenOf };
