import type { Mode } from '../../../../domain/mode';
import { type DurationWords, durationIn } from '../../../../ui/components/duration.presenter';
import type { Suggestion } from '../../domain/suggest-mode';

type ButtonWords = DurationWords & {
  readonly open: () => string;
  readonly about: (duration: string) => string;
  readonly by: (mode: Mode) => string;
  readonly openBy: (by: string, duration: string) => string;
};

type ButtonText = {
  readonly mode: Mode | undefined;
  readonly shown: string;
  readonly name: string | undefined;
};

const APPROXIMATE: Readonly<Record<Mode, boolean>> = { walk: false, bike: false, transit: true, car: true };

const buttonTextOf = (suggestion: Suggestion, words: ButtonWords): ButtonText => {
  if (suggestion.kind !== 'estimated') {
    return { mode: undefined, shown: words.open(), name: undefined };
  }
  const exact = durationIn(suggestion.minutes, words);
  const duration = APPROXIMATE[suggestion.mode] ? words.about(exact) : exact;
  return { mode: suggestion.mode, shown: duration, name: words.openBy(words.by(suggestion.mode), duration) };
};

export { type ButtonWords, buttonTextOf };
