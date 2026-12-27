import {
  distinctUntilChanged,
  EMPTY,
  filter,
  finalize,
  map,
  merge,
  type Observable,
  pairwise,
  switchMap,
  takeUntil,
  tap,
  withLatestFrom
} from 'rxjs';
import { isLongAbsence } from './absence';
import { type FindVisitorPorts, viewOnVisitor } from './locate-at-opening';
import type { OpeningView } from './locate-me';

type CentreOnReturnPorts = FindVisitorPorts & {
  readonly now: () => number;
  readonly keepDeparture: (at: number) => void;
};

type CentreOnReturnInputs = {
  readonly installed: boolean;
  readonly seen: Observable<boolean>;
  readonly open: Observable<boolean>;
  readonly moves: Observable<unknown>;
};

type Glance = { readonly seen: boolean; readonly at: number };

const longAbsences = ({ now, keepDeparture }: CentreOnReturnPorts, seen: Observable<boolean>): Observable<unknown> =>
  seen.pipe(
    distinctUntilChanged(),
    map((isSeen): Glance => ({ seen: isSeen, at: now() })),
    pairwise(),
    tap(([, { seen: isSeen, at }]) => (isSeen ? undefined : keepDeparture(at))),
    filter(([before, after]) => after.seen && isLongAbsence(after.at - before.at)),
    finalize(() => keepDeparture(now()))
  );

const centreOnReturn =
  (ports: CentreOnReturnPorts) =>
  ({ installed, seen, open, moves }: CentreOnReturnInputs): Observable<OpeningView> =>
    installed
      ? longAbsences(ports, seen).pipe(
          withLatestFrom(open),
          filter(([, isOpen]) => !isOpen),
          switchMap(() =>
            viewOnVisitor(ports).pipe(
              takeUntil(merge(moves, open.pipe(filter(Boolean)), seen.pipe(filter((isSeen: boolean) => !isSeen))))
            )
          )
        )
      : EMPTY;

export { centreOnReturn };
