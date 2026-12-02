import { concat, concatMap, defer, EMPTY, endWith, from, map, type Observable, switchMap, take, takeUntil, timer } from 'rxjs';

type ExampleForms = {
  readonly long: readonly string[];
  readonly short: readonly string[];
};

type TypedExamplesPorts = {
  readonly fits: (text: string) => boolean;
  readonly still: boolean;
};

type TypedExamplesInputs = {
  readonly start: Observable<void>;
  readonly stop: Observable<void>;
};

type Frame = {
  readonly text: string;
  readonly after: number;
};

const FIRST_DELAY = 900;

const TYPING_DELAY = 32;

const HOLDING_DELAY = 850;

const ERASING_DELAY = 12;

const typingOf = (example: string): readonly Frame[] =>
  Array.from({ length: example.length }, (_, typed) => ({ text: example.slice(0, typed + 1), after: TYPING_DELAY }));

const erasingOf = (example: string): readonly Frame[] =>
  Array.from({ length: example.length }, (_, erased) => ({
    text: example.slice(0, example.length - erased - 1),
    after: erased === 0 ? HOLDING_DELAY : ERASING_DELAY
  }));

const framesOf = (example: string): readonly Frame[] => [...typingOf(example), ...erasingOf(example)];

const shown = ({ text, after }: Frame): Observable<string> => timer(after).pipe(map(() => text));

const formOf = ({ long, short }: ExampleForms, fits: (text: string) => boolean): readonly string[] =>
  long.every(fits) ? long : short;

const typedExamples =
  ({ fits, still }: TypedExamplesPorts) =>
  (forms: ExampleForms) =>
  ({ start, stop }: TypedExamplesInputs): Observable<string> =>
    still
      ? EMPTY
      : start.pipe(
          take(1),
          switchMap(() =>
            concat(
              timer(FIRST_DELAY).pipe(switchMap(() => EMPTY)),
              defer(() => from(formOf(forms, fits).flatMap(framesOf))).pipe(concatMap(shown))
            )
          ),
          takeUntil(stop),
          endWith('')
        );

export { type ExampleForms, typedExamples };
