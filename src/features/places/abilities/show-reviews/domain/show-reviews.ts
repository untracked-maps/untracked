import { catchError, distinctUntilChanged, map, type Observable, of, shareReplay, startWith, switchMap } from 'rxjs';

type Rating = {
  readonly ratingValue: number;
};

type Person = {
  readonly name: string;
};

type Review = {
  readonly reviewRating: Rating;
  readonly datePublished: string;
  readonly reviewBody?: string;
  readonly author?: Person;
  readonly image?: readonly string[];
};

type AggregateRating = {
  readonly ratingValue: number;
  readonly reviewCount: number;
};

type Reviewed = {
  readonly aggregateRating: AggregateRating;
  readonly review: readonly Review[];
};

type ReviewedPlace = {
  readonly id: string;
  readonly kind?: string;
  readonly family?: string;
};

type LoadReviews = (place: ReviewedPlace) => Observable<Reviewed>;

type ShownReview = {
  readonly rating: number;
  readonly published: string;
  readonly text?: string;
  readonly author?: string;
  readonly photos: readonly string[];
};

type ReviewsView =
  | { readonly status: 'none' }
  | {
      readonly status: 'rated';
      readonly id: string;
      readonly average: number;
      readonly count: number;
      readonly ranks: boolean;
      readonly reviews: readonly ShownReview[];
    };

type ShowReviewsPorts = {
  readonly loadReviews: LoadReviews;
};

type ShowReviewsInputs = {
  readonly opened: Observable<ReviewedPlace | undefined>;
};

const NONE: ReviewsView = { status: 'none' };

const FEWEST_TO_RANK = 3;

const SITE_PATH = /^(?:[a-z0-9-]+\/)+[a-z0-9-]+\.[a-z0-9]+$/u;

const shownOf = ({ reviewRating, datePublished, reviewBody, author, image }: Review): ShownReview => ({
  rating: reviewRating.ratingValue,
  published: datePublished,
  ...(reviewBody === undefined ? {} : { text: reviewBody }),
  ...(author === undefined ? {} : { author: author.name }),
  photos: image?.filter((path) => SITE_PATH.test(path)) ?? []
});

const newestFirst = (one: ShownReview, other: ShownReview): number => other.published.localeCompare(one.published);

const viewOf =
  (id: string) =>
  ({ aggregateRating: { ratingValue, reviewCount }, review }: Reviewed): ReviewsView =>
    reviewCount < 1
      ? NONE
      : {
          status: 'rated',
          id,
          average: ratingValue,
          count: reviewCount,
          ranks: reviewCount >= FEWEST_TO_RANK,
          reviews: review.map(shownOf).toSorted(newestFirst)
        };

const shownFor =
  (loadReviews: LoadReviews) =>
  (place: ReviewedPlace | undefined): Observable<ReviewsView> =>
    place === undefined
      ? of(NONE)
      : loadReviews(place).pipe(
          map(viewOf(place.id)),
          catchError(() => of(NONE)),
          startWith(NONE)
        );

const showReviews =
  ({ loadReviews }: ShowReviewsPorts) =>
  ({ opened }: ShowReviewsInputs): Observable<ReviewsView> =>
    opened.pipe(
      distinctUntilChanged((previous, next) => previous?.id === next?.id),
      switchMap(shownFor(loadReviews)),
      startWith(NONE),
      distinctUntilChanged(),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export { type LoadReviews, type Review, type Reviewed, type ReviewedPlace, type ReviewsView, type ShownReview, showReviews };
