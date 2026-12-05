import { first, map, type Observable, takeUntil, timer } from 'rxjs';
import type { Found } from '../../../domain/found';
import type { Coordinates } from '../../../domain/place';
import { isDouble } from './doubles';

type SearchOnline = (query: string, near: Coordinates) => Observable<readonly Found[]>;

type Covers = (at: Coordinates) => boolean;

type OnlineAnswersPorts = {
  readonly searchOnline: SearchOnline;
  readonly covers: Covers;
};

type Asked = {
  readonly query: string;
  readonly near: Coordinates;
  readonly local: readonly Found[];
  readonly strong: boolean;
};

type AskOnline = (asked: Asked) => Observable<readonly Found[]>;

const MOST_RESULTS = 7;

const PATIENCE_WITH_DATA = 4000;

const PATIENCE_ELSEWHERE = 10_000;

const FARTHEST_IN_DEGREES = 25;

const isNear =
  (near: Coordinates) =>
  ({ coordinates }: Found): boolean =>
    Math.hypot(coordinates.longitude - near.longitude, coordinates.latitude - near.latitude) <= FARTHEST_IN_DEGREES;

const isZone = ({ kind }: Found): boolean => kind === 'district';

const mergedWith =
  ({ near, local, strong }: Asked, covered: boolean) =>
  (online: readonly Found[]): readonly Found[] => {
    const added = online.filter((found) => !isDouble(local)(found) && (!(strong && covered) || isNear(near)(found)));
    const zones = local.filter(isZone);
    const others = local.filter((found) => !isZone(found));
    return (strong ? [...zones, ...others, ...added] : [...zones, ...added, ...others]).slice(0, MOST_RESULTS);
  };

const onlineAnswers =
  ({ searchOnline, covers }: OnlineAnswersPorts): AskOnline =>
  (asked: Asked): Observable<readonly Found[]> => {
    const covered = covers(asked.near);
    return searchOnline(asked.query, asked.near).pipe(
      takeUntil(timer(covered ? PATIENCE_WITH_DATA : PATIENCE_ELSEWHERE)),
      first(),
      map(mergedWith(asked, covered))
    );
  };

export { type AskOnline, type Covers, onlineAnswers, type SearchOnline };
