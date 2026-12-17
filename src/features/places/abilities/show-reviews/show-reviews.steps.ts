import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { lastValueFrom, type Observable, of, throwError } from 'rxjs';
import { type Reviewed, type ReviewsView, showReviews } from './domain/show-reviews';

type ReviewsWorld = World & {
  reviewed: Reviewed | undefined;
  view: ReviewsView;
};

const PLACE = { id: 'cafe-des-lilas' };

const loadFrom = (reviewed: Reviewed | undefined) => (): Observable<Reviewed> =>
  reviewed === undefined ? throwError(() => new Error('The review service does not answer.')) : of(reviewed);

const viewOf = (world: ReviewsWorld, ...opened: readonly (typeof PLACE | undefined)[]): Promise<ReviewsView> =>
  lastValueFrom(showReviews({ loadReviews: loadFrom(world.reviewed) })({ opened: of(...opened) }));

const ratedOf = (view: ReviewsView): Extract<ReviewsView, { readonly status: 'rated' }> | undefined =>
  view.status === 'rated' ? view : undefined;

Given(
  /^a place whose reviews average (?<average>\S+) out of (?<count>\d+) reviews?$/u,
  function aPlaceWhoseReviewsAverage(this: ReviewsWorld, average: string, count: string) {
    this.reviewed = { aggregateRating: { ratingValue: Number(average), reviewCount: Number(count) }, review: [] };
  }
);

Given('its reviews', function itsReviews(this: ReviewsWorld, table: DataTable) {
  const review = table.rows().map(([rating, published = '']) => ({
    reviewRating: { ratingValue: Number(rating) },
    datePublished: published
  }));
  this.reviewed = this.reviewed === undefined ? undefined : { ...this.reviewed, review };
});

Given('the review service does not answer', function theReviewServiceDoesNotAnswer(this: ReviewsWorld) {
  this.reviewed = undefined;
});

When('the visitor opens its reviews', async function theVisitorOpensItsSheet(this: ReviewsWorld) {
  this.view = await viewOf(this, PLACE);
});

When(
  'the visitor opens its reviews, then closes the sheet',
  async function theVisitorOpensItsSheetThenClosesIt(this: ReviewsWorld) {
    this.view = await viewOf(this, PLACE, undefined);
  }
);

Then(
  /^its rating is (?<average>\S+) out of (?<count>\d+) reviews?$/u,
  function itsRatingIs(this: ReviewsWorld, average: string, count: string) {
    const rated = ratedOf(this.view);
    assert.deepEqual([rated?.average, rated?.count], [Number(average), Number(count)]);
  }
);

Then('its reviews are rated', function itsReviewsAreRated(this: ReviewsWorld, table: DataTable) {
  assert.deepEqual(
    ratedOf(this.view)?.reviews.map(({ rating }) => String(rating)),
    table.raw().flat()
  );
});

Then('it shows no review', function itShowsNoReview(this: ReviewsWorld) {
  assert.deepEqual(this.view, { status: 'none' });
});

Then(/^its rating may (?<not>not )?rank it$/u, function itsRatingMayRankIt(this: ReviewsWorld, not: string | null | undefined) {
  assert.equal(ratedOf(this.view)?.ranks, (not ?? '') === '');
});
