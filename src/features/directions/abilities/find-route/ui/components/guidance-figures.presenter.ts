import { type DurationWords, durationIn, MINUTES_PER_HOUR } from '../../../../ui/components/duration.presenter';

type Figure = { readonly value: string; readonly unit: string };

const LAST_WORD = /\s\S+$/u;

const figureOf = (measure: string): Figure => {
  const end = measure.search(LAST_WORD);
  return { value: measure.slice(0, end), unit: measure.slice(end + 1) };
};

const durationFigureOf = (minutes: number, words: DurationWords): Figure => {
  const figure = figureOf(words.minutes(minutes));
  return minutes < MINUTES_PER_HOUR ? figure : { ...figure, value: durationIn(minutes, words) };
};

export { durationFigureOf, type Figure, figureOf };
