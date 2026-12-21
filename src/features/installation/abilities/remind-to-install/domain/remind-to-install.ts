import { combineLatest, distinctUntilChanged, map, merge, type Observable } from 'rxjs';

type Memory = {
  readonly days: readonly string[];
  readonly used: boolean;
  readonly later: readonly string[];
};

type RemindToInstallPorts = {
  readonly remembered: () => Memory;
  readonly remember: (memory: Memory) => void;
  readonly today: () => string;
};

type RemindToInstallInputs = {
  readonly returns: Observable<unknown>;
  readonly signs: Observable<unknown>;
  readonly answers: Observable<unknown>;
  readonly free: Observable<boolean>;
  readonly installable: Observable<boolean>;
};

type Change = (memory: Memory, today: string) => Memory;

const DAYS_OF_USE = 3;

const DAYS_BEFORE_THE_LAST_REMINDER = 14;

const MILLISECONDS_A_DAY = 86_400_000;

const opened: Change = (memory, today) =>
  memory.days.includes(today) ? memory : { ...memory, days: [...memory.days, today].slice(0, DAYS_OF_USE) };

const used: Change = (memory) => ({ ...memory, used: true });

const answered: Change = (memory, today) => ({ ...memory, later: [...memory.later, today] });

const daysBetween = (day: string, today: string): number => (Date.parse(today) - Date.parse(day)) / MILLISECONDS_A_DAY;

const isDue = ({ days, used: hasUsed, later: [first, last] }: Memory, today: string): boolean => {
  if (first === undefined) {
    return hasUsed || days.length === DAYS_OF_USE;
  }
  return last === undefined && daysBetween(first, today) >= DAYS_BEFORE_THE_LAST_REMINDER;
};

const remindToInstall =
  ({ remembered, remember, today }: RemindToInstallPorts) =>
  ({ returns, signs, answers, free, installable }: RemindToInstallInputs): Observable<boolean> =>
    combineLatest([
      merge(returns.pipe(map(() => opened)), signs.pipe(map(() => used)), answers.pipe(map(() => answered))).pipe(
        map((change) => {
          const day = today();
          const memory = change(remembered(), day);
          remember(memory);
          return isDue(memory, day);
        })
      ),
      free,
      installable
    ]).pipe(
      map((conditions) => conditions.every(Boolean)),
      distinctUntilChanged()
    );

export { type Memory, type RemindToInstallInputs, type RemindToInstallPorts, remindToInstall };
