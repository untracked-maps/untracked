import {
  catchError,
  combineLatest,
  concat,
  distinctUntilChanged,
  EMPTY,
  filter,
  map,
  type Observable,
  of,
  shareReplay,
  startWith,
  switchMap
} from 'rxjs';
import { type Coordinates, metresBetween } from '../../../domain/distance';

type Review = {
  readonly reviewRating: { readonly ratingValue: number };
  readonly datePublished: string;
  readonly reviewBody?: string;
  readonly author?: { readonly name: string };
  readonly image?: readonly string[];
};

type AggregateRating = {
  readonly ratingValue: number;
  readonly reviewCount: number;
};

type Reviewed = {
  readonly aggregateRating: AggregateRating;
  readonly review: readonly Review[];
  readonly yours?: Review;
};

type ReviewedPlace = {
  readonly id: string;
  readonly coordinates?: Coordinates;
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

type Invitation = 'none' | 'section' | 'nearby';

type ReviewsView =
  | { readonly status: 'none' }
  | { readonly status: 'unrated'; readonly id: string; readonly invitation: Exclude<Invitation, 'none'> }
  | {
      readonly status: 'rated';
      readonly id: string;
      readonly average: number;
      readonly count: number;
      readonly ranks: boolean;
      readonly reviews: readonly ShownReview[];
      readonly yours?: ShownReview;
      readonly invitation: Invitation;
    };

type ShowReviewsPorts = {
  readonly loadReviews: LoadReviews;
};

type ShowReviewsInputs = {
  readonly opened: Observable<ReviewedPlace | undefined>;
  readonly position?: Observable<Coordinates | undefined>;
  readonly changed?: Observable<string>;
};

type Loaded = {
  readonly place: ReviewedPlace;
  readonly reviewed: Reviewed;
};

const NONE: ReviewsView = { status: 'none' };

const FEWEST_TO_RANK = 3;

const NEARBY_WITHIN = 100;

const SITE_PATH = /^(?:[a-z0-9-]+\/)+[a-z0-9-]+\.[a-z0-9]+$/u;

const TAKEN_PHOTO = /^data:image\/jpeg;base64,[a-z0-9+/]+={0,2}$/iu;

const shownWith =
  (photo: RegExp) =>
  ({ reviewRating, datePublished, reviewBody, author, image }: Review): ShownReview => ({
    rating: reviewRating.ratingValue,
    published: datePublished,
    ...(reviewBody === undefined ? {} : { text: reviewBody }),
    ...(author === undefined ? {} : { author: author.name }),
    photos: [...new Set(image?.filter((path) => photo.test(path)))]
  });

const invitationOf = (reviewed: boolean, near: boolean): Invitation => {
  if (reviewed) {
    return 'none';
  }
  return near ? 'nearby' : 'section';
};

const newestFirst = (one: ShownReview, other: ShownReview): number => other.published.localeCompare(one.published);

const isNear = (place: ReviewedPlace, position: Coordinates | undefined): boolean =>
  place.coordinates !== undefined &&
  position !== undefined &&
  Math.floor(metresBetween(position, place.coordinates)) < NEARBY_WITHIN;

type Placed = {
  readonly loaded: Loaded | undefined;
  readonly near: boolean;
};

const placedAt = ([loaded, position]: readonly [Loaded | undefined, Coordinates | undefined]): Placed => ({
  loaded,
  near: loaded !== undefined && isNear(loaded.place, position)
});

const samePlacing = (previous: Placed, next: Placed): boolean => previous.loaded === next.loaded && previous.near === next.near;

const viewOf = ({ loaded, near }: Placed): ReviewsView => {
  if (loaded === undefined) {
    return NONE;
  }
  const {
    place,
    reviewed: { aggregateRating, review, yours }
  } = loaded;
  const { id } = place;
  return aggregateRating.reviewCount < 1
    ? { status: 'unrated', id, invitation: near ? 'nearby' : 'section' }
    : {
        status: 'rated',
        id,
        average: aggregateRating.ratingValue,
        count: aggregateRating.reviewCount,
        ranks: aggregateRating.reviewCount >= FEWEST_TO_RANK,
        reviews: review.map(shownWith(SITE_PATH)).toSorted(newestFirst),
        ...(yours === undefined ? {} : { yours: shownWith(TAKEN_PHOTO)(yours) }),
        invitation: invitationOf(yours !== undefined, near)
      };
};

const loadedFor =
  (loadReviews: LoadReviews, changed: Observable<string>) =>
  (place: ReviewedPlace | undefined): Observable<Loaded | undefined> =>
    place === undefined
      ? of(undefined)
      : concat(
          of(undefined),
          changed.pipe(
            filter((id) => id === place.id),
            startWith(place.id),
            switchMap(() =>
              loadReviews(place).pipe(
                map((reviewed): Loaded | undefined => ({ place, reviewed })),
                catchError(() => of(undefined))
              )
            )
          )
        );

const showReviews =
  ({ loadReviews }: ShowReviewsPorts) =>
  ({ opened, position = of(undefined), changed = EMPTY }: ShowReviewsInputs): Observable<ReviewsView> =>
    combineLatest([
      opened.pipe(
        distinctUntilChanged((previous, next) => previous?.id === next?.id),
        switchMap(loadedFor(loadReviews, changed))
      ),
      position.pipe(startWith(undefined))
    ]).pipe(
      map(placedAt),
      distinctUntilChanged(samePlacing),
      map(viewOf),
      startWith(NONE),
      distinctUntilChanged(),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export {
  type Invitation,
  type LoadReviews,
  type Review,
  type Reviewed,
  type ReviewedPlace,
  type ReviewsView,
  type ShownReview,
  showReviews
};
