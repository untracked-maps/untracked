import { catchError, concatMap, map, type Observable, of, startWith, take, withLatestFrom } from 'rxjs';
import { type Coordinates, metresBetween } from '../../../domain/distance';
import { type Told, toldAfter } from './badges';
import type { Counted, Kind } from './counted';

const LEVELS = ['scout', 'ferryman', 'lookout', 'lighthouse'] as const;

type Level = (typeof LEVELS)[number];

type Contribution = {
  readonly kind: Kind;
  readonly place: string;
  readonly coordinates: Coordinates;
  readonly category?: string;
  readonly address?: { readonly postalCode: string; readonly addressLocality: string };
};

type Progress = {
  readonly level: Level;
  readonly missing: number;
  readonly share: number;
};

type Earned = {
  readonly status: 'earned';
  readonly kind: Kind;
  readonly points: number;
  readonly onTheSpot: boolean;
  readonly total: number;
  readonly reached: Level | undefined;
  readonly progress: Progress | undefined;
  readonly reviews: number;
  readonly badge: Told | undefined;
};

type Gain = { readonly status: 'uncounted'; readonly kind: Kind } | Earned;

type KeptContributions = () => Observable<readonly Counted[]>;

type EarnPointsPorts = {
  readonly keptContributions: KeptContributions;
  readonly keepContribution: (counted: Counted) => Observable<unknown>;
  readonly today: () => string;
};

type EarnPointsInputs = {
  readonly contributions: Observable<Contribution>;
  readonly positions: Observable<Coordinates | undefined>;
};

const SCALE: Readonly<Record<Kind, number>> = { review: 1, report: 2, correction: 3, hours: 5 };

const THRESHOLDS: Readonly<Record<Level, number>> = { scout: 1, ferryman: 5, lookout: 20, lighthouse: 50 };

const ON_THE_SPOT_METRES = 100;

const ON_THE_SPOT_FACTOR = 2;

const COUNTED_A_DAY = 20;

const totalOf = (counted: readonly Counted[]): number => counted.reduce((total, { points }) => total + points, 0);

const levelAt = (total: number): Level | undefined => LEVELS.findLast((level) => THRESHOLDS[level] <= total);

const thresholdBelow = (total: number): number =>
  Math.max(0, ...LEVELS.map((level) => THRESHOLDS[level]).filter((threshold) => threshold <= total));

const progressAt = (total: number): Progress | undefined => {
  const next = LEVELS.find((level) => THRESHOLDS[level] > total);
  if (next === undefined) {
    return undefined;
  }
  const from = thresholdBelow(total);
  return { level: next, missing: THRESHOLDS[next] - total, share: (total - from) / (THRESHOLDS[next] - from) };
};

const isOnTheSpot = (position: Coordinates | undefined, { coordinates }: Contribution): boolean =>
  position !== undefined && Math.trunc(metresBetween(position, coordinates)) < ON_THE_SPOT_METRES;

const whereOf = ({ category, address }: Contribution): Pick<Counted, 'category' | 'postalCode' | 'addressLocality'> => ({
  ...(category === undefined ? {} : { category }),
  ...(address === undefined ? {} : { postalCode: address.postalCode, addressLocality: address.addressLocality })
});

const earnedOf = (kept: readonly Counted[], counted: Counted, onTheSpot: boolean): Earned => {
  const before = totalOf(kept);
  const total = before + counted.points;
  const reached = levelAt(total);
  return {
    status: 'earned',
    kind: counted.kind,
    points: counted.points,
    onTheSpot,
    total,
    reached: reached === levelAt(before) ? undefined : reached,
    progress: progressAt(total),
    reviews: [...kept, counted].filter(({ kind }) => kind === 'review').length,
    badge: toldAfter(kept, counted)
  };
};

const gainOf =
  ({ keepContribution, today }: EarnPointsPorts, contribution: Contribution, position: Coordinates | undefined) =>
  (kept: readonly Counted[]): Observable<Gain> => {
    const day = today();
    if (kept.filter((one) => one.day === day).length >= COUNTED_A_DAY) {
      return of({ status: 'uncounted', kind: contribution.kind });
    }
    const onTheSpot = isOnTheSpot(position, contribution);
    const counted: Counted = {
      kind: contribution.kind,
      place: contribution.place,
      day,
      points: SCALE[contribution.kind] * (onTheSpot ? ON_THE_SPOT_FACTOR : 1),
      ...whereOf(contribution)
    };
    return keepContribution(counted).pipe(
      take(1),
      map(() => earnedOf(kept, counted, onTheSpot))
    );
  };

const earnPoints =
  (ports: EarnPointsPorts) =>
  ({ contributions, positions }: EarnPointsInputs): Observable<Gain> =>
    contributions.pipe(
      withLatestFrom(positions.pipe(startWith(undefined))),
      concatMap(([contribution, position]) =>
        ports.keptContributions().pipe(
          take(1),
          concatMap(gainOf(ports, contribution, position)),
          catchError(() => of<Gain>({ status: 'uncounted', kind: contribution.kind }))
        )
      )
    );

export {
  type Contribution,
  type Earned,
  earnPoints,
  type Gain,
  type KeptContributions,
  LEVELS,
  type Level,
  levelAt,
  type Progress,
  progressAt,
  SCALE,
  THRESHOLDS,
  totalOf
};
