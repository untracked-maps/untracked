import {
  concatMap,
  defaultIfEmpty,
  defer,
  distinctUntilChanged,
  filter,
  from,
  ignoreElements,
  map,
  merge,
  type Observable,
  of,
  startWith,
  switchMap,
  take,
  tap
} from 'rxjs';
import { type Coordinates, metresBetween } from '../../../domain/distance';

type Place = {
  readonly identifier: string;
  readonly name: string;
};

type Destination = Place & {
  readonly geo: Coordinates;
};

type ArriveAction = {
  readonly toLocation: Place;
  readonly endTime: string;
};

type Memory = {
  readonly arrivals: readonly ArriveAction[];
  readonly asked: readonly string[];
};

type Ended = {
  readonly to: Destination;
  readonly arrived: boolean;
  readonly position: Coordinates | undefined;
};

type Question = { readonly kind: 'none' } | { readonly kind: 'asked'; readonly place: Place };

type AskHowItWasPorts = {
  readonly remembered: () => Memory;
  readonly remember: (memory: Memory) => void;
  readonly rated: (identifier: string) => Observable<boolean>;
  readonly now: () => Date;
};

type AskHowItWasInputs = {
  readonly ends: Observable<Ended>;
  readonly returns: Observable<unknown>;
  readonly free: Observable<boolean>;
  readonly answers: Observable<unknown>;
};

const ARRIVED_WITHIN = 250;

const HOUR = 3_600_000;

const SOONEST: number = HOUR;

const HOURS_KEPT = 48;

const LATEST: number = HOURS_KEPT * HOUR;

const NONE: Question = { kind: 'none' };

const isNear = ({ to, arrived, position }: Ended): boolean =>
  position !== undefined && (arrived || Math.floor(metresBetween(position, to.geo)) < ARRIVED_WITHIN);

const ageOf = ({ endTime }: ArriveAction, now: Date): number => now.getTime() - Date.parse(endTime);

const isFresh =
  (now: Date) =>
  (arrival: ArriveAction): boolean =>
    ageOf(arrival, now) <= LATEST;

const isDue =
  (now: Date) =>
  (arrival: ArriveAction): boolean =>
    ageOf(arrival, now) >= SOONEST && isFresh(now)(arrival);

const isAt =
  (identifier: string) =>
  ({ toLocation }: ArriveAction): boolean =>
    toLocation.identifier === identifier;

const withArrival = ({ arrivals, asked }: Memory, { to }: Ended, now: Date): Memory => {
  const fresh = arrivals.filter(isFresh(now));
  const { identifier, name } = to;
  return fresh.some(isAt(identifier)) || asked.includes(identifier)
    ? { arrivals: fresh, asked }
    : { arrivals: [...fresh, { toLocation: { identifier, name }, endTime: now.toISOString() }], asked };
};

const byRecency = (first: ArriveAction, second: ArriveAction): number => Date.parse(second.endTime) - Date.parse(first.endTime);

const askedAbout = ({ arrivals, asked }: Memory, { toLocation }: ArriveAction, now: Date): Memory => ({
  arrivals: arrivals.filter(isFresh(now)).filter((arrival) => !isAt(toLocation.identifier)(arrival)),
  asked: [...asked, toLocation.identifier]
});

const dueWith = ({ remembered, remember, rated, now }: AskHowItWasPorts): Observable<Question> =>
  defer(() => {
    const memory = remembered();
    const today = now();
    return from(memory.arrivals.filter(isDue(today)).toSorted(byRecency)).pipe(
      concatMap((arrival) =>
        rated(arrival.toLocation.identifier).pipe(
          take(1),
          filter((isRated: boolean): boolean => !isRated),
          map(() => arrival)
        )
      ),
      take(1),
      tap((arrival) => remember(askedAbout(memory, arrival, today))),
      map((arrival): Question => ({ kind: 'asked', place: arrival.toLocation })),
      defaultIfEmpty(NONE)
    );
  });

const askHowItWas =
  (ports: AskHowItWasPorts) =>
  ({ ends, returns, free, answers }: AskHowItWasInputs): Observable<Question> =>
    merge(
      ends.pipe(
        filter(isNear),
        tap((end) => ports.remember(withArrival(ports.remembered(), end, ports.now()))),
        ignoreElements()
      ),
      returns.pipe(
        switchMap(() => free.pipe(take(1))),
        switchMap((isFree: boolean): Observable<Question> => (isFree ? dueWith(ports) : of(NONE)))
      ),
      answers.pipe(map(() => NONE))
    ).pipe(startWith(NONE), distinctUntilChanged());

export {
  ARRIVED_WITHIN,
  type ArriveAction,
  type AskHowItWasPorts,
  askHowItWas,
  type Destination,
  type Ended,
  LATEST,
  type Memory,
  type Place,
  type Question,
  SOONEST
};
