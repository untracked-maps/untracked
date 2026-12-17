import { defer, map, type Observable, of, throwError } from 'rxjs';
import { nicknameOf } from '../../../../domain/nicknames';
import type { LoadReviews, Review, Reviewed, ReviewedPlace } from '../../domain/show-reviews';
import TEXTS from './review-texts.json' with { type: 'json' };

type FakeReviewService = {
  readonly now: () => number;
  readonly failingAt: readonly string[];
  readonly yours?: (id: string) => Observable<Review | undefined>;
};

type Draw = (index: number) => number;

const SHARE_REVIEWED = 0.35;

const MOST_REVIEWS = 8;

const SHARE_WITH_TEXT = 0.7;

const SHARE_WITH_AUTHOR = 0.75;

const SHARE_WITH_PHOTOS = 0.15;

const MOST_PHOTOS = 2;

const PHOTO_SHADES = 12;

const DAYS_BACK = 730;

const DAY = 86_400_000;

const HIGHEST = 5;

const HALF = 0.5;

const SPAN = 2;

const LOWEST = 1;

const GOOD_FROM = 4;

const FAIR_FROM = 3;

const FIELD = {
  rating: 1,
  hasText: 2,
  text: 3,
  hasAuthor: 4,
  animal: 5,
  place: 6,
  hasPhotos: 7,
  photoCount: 8,
  shade: 9,
  age: 10
} as const;

const FIELDS_PER_REVIEW = 11;

const UNREVIEWED_KINDS: ReadonlySet<string | undefined> = new Set(['station']);

const PHOTO_FAMILIES: ReadonlySet<string> = new Set([
  'food',
  'cafe',
  'bar',
  'bakery',
  'shop',
  'culture',
  'sight',
  'nature',
  'health',
  'stay',
  'money',
  'fuel',
  'train'
]);

const STRING_BASE = 257;

const MODULUS = 67_108_859;

const SHIFT = 12_345;

const ROUNDS = 4;

const seedOf = (text: string): number =>
  [...text].reduce((seed, letter) => (seed * STRING_BASE + letter.charCodeAt(0)) % MODULUS, 1);

const mixed = (seed: number): number =>
  Array.from({ length: ROUNDS }).reduce<number>((value) => (value * value + SHIFT) % MODULUS, seed);

const drawsOf =
  (text: string): Draw =>
  (index: number): number =>
    mixed(seedOf(`${text}:${index}`)) / MODULUS;

const chance = (draw: number, share: number): boolean => Math.floor(draw + 1 - share) === 0;

const pick = <T>(items: readonly T[], draw: number): T | undefined => items[Math.floor(draw * items.length)];

const ratingOf = (quality: number, draw: number): number =>
  Math.min(HIGHEST, Math.max(LOWEST, Math.round(quality + (draw - HALF) * SPAN)));

const textsFor = (rating: number): readonly string[] => {
  if (rating >= GOOD_FROM) {
    return TEXTS.good;
  }
  return rating >= FAIR_FROM ? TEXTS.fair : TEXTS.poor;
};

const dateOf = (now: number, days: number): string => new Date(now - days * DAY).toISOString().slice(0, 10);

const photosOf = (family: string | undefined, count: number, draw: number): readonly string[] =>
  Array.from({ length: count }, (_, index) => {
    const shade = ((Math.floor(draw * PHOTO_SHADES) + index) % PHOTO_SHADES) + 1;
    const kind = family !== undefined && PHOTO_FAMILIES.has(family) ? family : 'none';
    return `photos/${kind}-${String(shade).padStart(2, '0')}.svg`;
  });

const textOf = (at: Draw, rating: number): Partial<Review> => {
  const text = chance(at(FIELD.hasText), SHARE_WITH_TEXT) ? pick(textsFor(rating), at(FIELD.text)) : undefined;
  return text === undefined ? {} : { reviewBody: text };
};

const authorOf = (at: Draw): Partial<Review> =>
  chance(at(FIELD.hasAuthor), SHARE_WITH_AUTHOR) ? { author: { name: nicknameOf(at(FIELD.animal), at(FIELD.place)) } } : {};

const imageOf = (at: Draw, family: string | undefined): Partial<Review> =>
  chance(at(FIELD.hasPhotos), SHARE_WITH_PHOTOS)
    ? { image: photosOf(family, 1 + Math.floor(at(FIELD.photoCount) * MOST_PHOTOS), at(FIELD.shade)) }
    : {};

const reviewOf =
  (place: ReviewedPlace, draw: Draw, quality: number, now: number) =>
  (index: number): Review => {
    const at = (field: number): number => draw(index * FIELDS_PER_REVIEW + field);
    const rating = ratingOf(quality, at(FIELD.rating));
    return {
      reviewRating: { ratingValue: rating },
      datePublished: dateOf(now, Math.floor(at(FIELD.age) * DAYS_BACK)),
      ...textOf(at, rating),
      ...authorOf(at),
      ...imageOf(at, place.family)
    };
  };

const averageOf = (review: readonly Review[]): number =>
  review.reduce((sum, { reviewRating }) => sum + reviewRating.ratingValue, 0) / review.length;

const reviewedOf = (place: ReviewedPlace, now: number): Reviewed => {
  const draw = drawsOf(place.id);
  if (UNREVIEWED_KINDS.has(place.kind) || !chance(draw(0), SHARE_REVIEWED)) {
    return { aggregateRating: { ratingValue: 0, reviewCount: 0 }, review: [] };
  }
  const count = 1 + Math.floor(draw(1) ** 2 * MOST_REVIEWS);
  const quality = FAIR_FROM + draw(2) * 2;
  const review = Array.from({ length: count }, (_, index) => reviewOf(place, draw, quality, now)(index + 1));
  return { aggregateRating: { ratingValue: averageOf(review), reviewCount: count }, review };
};

const withYours = (reviewed: Reviewed, yours: Review | undefined): Reviewed => {
  if (yours === undefined) {
    return reviewed;
  }
  const { ratingValue, reviewCount } = reviewed.aggregateRating;
  return {
    aggregateRating: {
      ratingValue: (ratingValue * reviewCount + yours.reviewRating.ratingValue) / (reviewCount + 1),
      reviewCount: reviewCount + 1
    },
    review: reviewed.review,
    yours
  };
};

const fakeReviews =
  ({ now, failingAt, yours = (): Observable<Review | undefined> => of(undefined) }: FakeReviewService): LoadReviews =>
  (place: ReviewedPlace): Observable<Reviewed> =>
    defer(() =>
      failingAt.includes(place.id)
        ? throwError(() => new Error('The fake review service fails for this place.'))
        : yours(place.id).pipe(map((own) => withYours(reviewedOf(place, now()), own)))
    );

export { fakeReviews };
