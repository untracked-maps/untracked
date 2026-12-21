import { concatMap, map, merge, type Observable, of, take } from 'rxjs';
import { type BadgeProgress, badgesOf, reviewBadgesEarned } from './badges';
import type { Counted, Kind } from './counted';
import { type KeptContributions, type Level, levelAt, type Progress, progressAt, totalOf } from './earn-points';

type Contributions = {
  readonly total: number;
  readonly level: Level | undefined;
  readonly progress: Progress | undefined;
  readonly counts: Readonly<Record<Kind, number>>;
  readonly badges: readonly BadgeProgress[];
  readonly fresh: boolean;
};

type MyContributionsPorts = {
  readonly keptContributions: KeptContributions;
  readonly keptSeen: () => Observable<number>;
  readonly keepSeen: (seen: number) => Observable<unknown>;
};

type MyContributionsInputs = {
  readonly changes: Observable<unknown>;
  readonly openings: Observable<unknown>;
};

const countsOf = (kept: readonly Counted[]): Readonly<Record<Kind, number>> => {
  const countOf = (counted: Kind): number => kept.filter(({ kind }) => kind === counted).length;
  return { review: countOf('review'), report: countOf('report'), correction: countOf('correction'), hours: countOf('hours') };
};

const contributionsOf = (kept: readonly Counted[], seen: number): Contributions => {
  const total = totalOf(kept);
  return {
    total,
    level: levelAt(total),
    progress: progressAt(total),
    counts: countsOf(kept),
    badges: badgesOf(kept),
    fresh: reviewBadgesEarned(kept) > reviewBadgesEarned(kept.slice(0, seen))
  };
};

const seenAfter =
  ({ keptSeen, keepSeen }: MyContributionsPorts, opened: boolean) =>
  (kept: readonly Counted[]): Observable<number> =>
    opened
      ? keepSeen(kept.length).pipe(
          take(1),
          map(() => kept.length)
        )
      : keptSeen().pipe(take(1));

const myContributions =
  (ports: MyContributionsPorts) =>
  ({ changes, openings }: MyContributionsInputs): Observable<Contributions> =>
    merge(of(false), changes.pipe(map(() => false)), openings.pipe(map(() => true))).pipe(
      concatMap((opened) =>
        ports.keptContributions().pipe(
          take(1),
          concatMap((kept) => seenAfter(ports, opened)(kept).pipe(map((seen) => contributionsOf(kept, seen))))
        )
      )
    );

export { type Contributions, type MyContributionsPorts, myContributions };
