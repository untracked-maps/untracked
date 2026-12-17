import type { ReviewsView } from './show-reviews';

type Rated = {
  readonly average: number;
  readonly count: number;
};

const ratedIn = (view: ReviewsView): Rated | undefined =>
  view.status === 'rated' ? { average: view.average, count: view.count } : undefined;

const photosIn = (view: ReviewsView): readonly string[] =>
  view.status === 'rated' ? [view.yours, ...view.reviews].flatMap((review) => review?.photos ?? []) : [];

export { photosIn, ratedIn };
