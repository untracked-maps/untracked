import { m } from '#i18n/messages';

const STARS = 5;

const RATINGS: readonly number[] = Array.from({ length: STARS }, (_, index) => index + 1);

const starsLabel = (rating: number): string =>
  rating === 1 ? m.place_reviews_stars_one({ count: rating }) : m.place_reviews_stars_many({ count: rating });

export { RATINGS, STARS, starsLabel };
