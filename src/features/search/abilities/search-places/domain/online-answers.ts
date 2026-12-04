import { map, merge, type Observable, switchMap, take, throwError, timer } from 'rxjs';
import { kilometresBetween } from '../../../domain/distance';
import type { Found } from '../../../domain/found';
import type { Coordinates } from '../../../domain/place';
import { normalised } from '../../../domain/text';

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

const SAME_SPOT_IN_METRES = 250;

const METRES_PER_KILOMETRE = 1000;

const FARTHEST_IN_DEGREES = 25;

const GIVEN_UP = 'The online search gave up.';

const isDouble =
  (local: readonly Found[]) =>
  (online: Found): boolean =>
    local.some(
      (known) =>
        known.id === online.id ||
        (normalised(known.name) === normalised(online.name) &&
          Math.round(kilometresBetween(known.coordinates, online.coordinates) * METRES_PER_KILOMETRE) < SAME_SPOT_IN_METRES)
    );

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
    const givenUp = timer(covered ? PATIENCE_WITH_DATA : PATIENCE_ELSEWHERE).pipe(
      switchMap(() => throwError(() => new Error(GIVEN_UP)))
    );
    return merge(searchOnline(asked.query, asked.near), givenUp).pipe(take(1), map(mergedWith(asked, covered)));
  };

export { type AskOnline, type Covers, onlineAnswers, type SearchOnline };
