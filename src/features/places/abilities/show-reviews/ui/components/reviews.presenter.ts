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

const DAY = 86_400_000;

const dayBefore = (day: string): string => new Date(Date.parse(day) - DAY).toISOString().slice(0, 10);

const whenOf = (published: string, today: string, locale: string): string => {
  if (published === today) {
    return m.place_reviews_today();
  }
  return published === dayBefore(today) ? m.place_reviews_yesterday() : monthOf(published, locale);
};

const authorName = (author: string | undefined): string => author ?? m.place_reviews_anonymous();

const simulatedText = (yours: boolean): string => (yours ? m.place_reviews_simulated_yours() : m.place_reviews_simulated());

const RATINGS: readonly number[] = Array.from({ length: STARS }, (_, index) => index + 1);

export { authorName, averageLabel, averageText, countText, filledStars, RATINGS, simulatedText, starsLabel, whenOf };
