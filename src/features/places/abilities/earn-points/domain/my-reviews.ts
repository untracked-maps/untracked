import { combineLatest, map, type Observable, startWith, switchMap } from 'rxjs';
import type { NearbyPlace } from './to-do-nearby';

type KeptRating = {
  readonly place: string;
  readonly rating: number;
};

type RatedPlace = {
  readonly place: NearbyPlace;
  readonly rating: number;
};

type MyReviewsPorts = {
  readonly places: () => Observable<readonly NearbyPlace[]>;
  readonly keptRatings: () => Observable<readonly KeptRating[]>;
};

type MyReviewsInputs = {
  readonly changes: Observable<unknown>;
};

const ratedIn =
  (places: readonly NearbyPlace[]) =>
  ({ place, rating }: KeptRating): readonly RatedPlace[] => {
    const found = places.find(({ id }) => id === place);
    return found === undefined ? [] : [{ place: found, rating }];
  };

const myReviews =
  ({ places, keptRatings }: MyReviewsPorts) =>
  ({ changes }: MyReviewsInputs): Observable<readonly RatedPlace[]> =>
    combineLatest([places(), changes.pipe(startWith(undefined))]).pipe(
      switchMap(([all]) => keptRatings().pipe(map((kept) => kept.flatMap(ratedIn(all)))))
    );

export { type KeptRating, myReviews, type RatedPlace };
