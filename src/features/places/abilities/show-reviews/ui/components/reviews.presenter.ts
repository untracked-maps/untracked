import { m } from '#i18n/messages';

const STARS = 5;

const averageText = (average: number, locale: string): string =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(average);

const averageLabel = (average: number, locale: string): string =>
  m.place_reviews_average({ note: averageText(average, locale) });

const filledStars = (rating: number): readonly boolean[] =>
  Array.from({ length: STARS }, (_, index) => index < Math.round(rating));

const countText = (count: number): string =>
  count === 1 ? m.place_reviews_count_one({ count }) : m.place_reviews_count_many({ count });

const starsLabel = (rating: number): string =>
  rating === 1 ? m.place_reviews_stars_one({ count: rating }) : m.place_reviews_stars_many({ count: rating });

const monthOf = (published: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(published));

const authorName = (author: string | undefined): string => author ?? m.place_reviews_anonymous();

export { authorName, averageLabel, averageText, countText, filledStars, monthOf, starsLabel };
