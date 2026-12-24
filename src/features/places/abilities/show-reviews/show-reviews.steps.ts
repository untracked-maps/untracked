import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, lastValueFrom, type Observable, of, Subject, take, throwError } from 'rxjs';
import { type Review, type Reviewed, type ReviewsView, showReviews } from './domain/show-reviews';

type ReviewsWorld = World & {
  reviewed: Reviewed | undefined;
  position: { readonly longitude: number; readonly latitude: number } | undefined;
  view: ReviewsView;
};

const PLACE = { id: 'cafe-des-lilas', coordinates: { longitude: 2.35, latitude: 48.85 } };

const METRES_PER_DEGREE = 111_195.08;

const LOADED_THEN_CHANGED = 3;

const loadFrom = (reviewed: Reviewed | undefined) => (): Observable<Reviewed> =>
  reviewed === undefined ? throwError(() => new Error('The review service does not answer.')) : of(reviewed);

const viewOf = (world: ReviewsWorld, ...opened: readonly (typeof PLACE | undefined)[]): Promise<ReviewsView> =>
  lastValueFrom(
    showReviews({ loadReviews: loadFrom(world.reviewed) })({ opened: of(...opened), position: of(world.position) })
  );

const ratedOf = (view: ReviewsView): Extract<ReviewsView, { readonly status: 'rated' }> | undefined =>
  view.status === 'rated' ? view : undefined;

const yoursOf = (rating: string, published: string): Review => ({
  reviewRating: { ratingValue: Number(rating) },
  datePublished: published
});

Given(
  /^a place whose reviews average (?<average>\S+) out of (?<count>\d+) reviews?$/u,
  function aPlaceWhoseReviewsAverage(this: ReviewsWorld, average: string, count: string) {
    this.reviewed = { aggregateRating: { ratingValue: Number(average), reviewCount: Number(count) }, review: [] };
  }
);

Given('its reviews', function itsReviews(this: ReviewsWorld, table: DataTable) {
  const review = table.rows().map(([rating = '', published = '']) => yoursOf(rating, published));
  this.reviewed = this.reviewed === undefined ? undefined : { ...this.reviewed, review };
});

Given(
  /^the visitor's review rated (?<rating>\d), published (?<published>\S+)$/u,
  function theVisitorsReview(this: ReviewsWorld, rating: string, published: string) {
    this.reviewed = this.reviewed === undefined ? undefined : { ...this.reviewed, yours: yoursOf(rating, published) };
  }
);

Given("the visitor's review holds the photos", function theVisitorsReviewHolds(this: ReviewsWorld, table: DataTable) {
  const yours = this.reviewed?.yours;
  this.reviewed =
    this.reviewed === undefined || yours === undefined
      ? undefined
      : { ...this.reviewed, yours: { ...yours, image: table.raw().flat() } };
});

Given(/^the visitor is (?<metres>\d+) m away$/u, function theVisitorIsAway(this: ReviewsWorld, metres: string) {
  this.position = { ...PLACE.coordinates, latitude: PLACE.coordinates.latitude + Number(metres) / METRES_PER_DEGREE };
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

When(
  /^the visitor opens its reviews, then the service counts the visitor's review rated (?<rating>\d), averaging (?<average>\S+) out of (?<count>\d+) reviews$/u,
  async function theServiceCountsTheVisitorsReview(this: ReviewsWorld, rating: string, average: string, count: string) {
    const answers = new BehaviorSubject(this.reviewed);
    const changed = new Subject<string>();
    const views = showReviews({ loadReviews: () => loadFrom(answers.value)() })({ opened: of(PLACE), changed });
    const last = lastValueFrom(views.pipe(take(LOADED_THEN_CHANGED)));
    answers.next({
      aggregateRating: { ratingValue: Number(average), reviewCount: Number(count) },
      review: this.reviewed?.review ?? [],
      yours: yoursOf(rating, '2026-12-17')
    });
    changed.next(PLACE.id);
    this.view = await last;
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

Then(/^the visitor's review is rated (?<rating>\d)$/u, function theVisitorsReviewIsRated(this: ReviewsWorld, rating: string) {
  assert.equal(ratedOf(this.view)?.yours?.rating, Number(rating));
});

Then("the visitor's review shows the photos", function theVisitorsReviewShows(this: ReviewsWorld, table: DataTable) {
  assert.deepEqual(ratedOf(this.view)?.yours?.photos, table.raw().flat());
});

Then('it shows no review', function itShowsNoReview(this: ReviewsWorld) {
  assert.deepEqual(this.view, { status: 'none' });
});

Then('it invites the visitor to be the first', function itInvitesToBeTheFirst(this: ReviewsWorld) {
  assert.deepEqual(this.view, { status: 'unrated', id: PLACE.id, invitation: 'section' });
});

Then(
  /^it invites the visitor (?<where>as usual|on the spot|nowhere)$/u,
  function itInvitesTheVisitor(this: ReviewsWorld, where: string) {
    const invitations: Readonly<Record<string, string>> = { 'as usual': 'section', 'on the spot': 'nearby' };
    assert.equal(this.view.status === 'none' ? undefined : this.view.invitation, invitations[where] ?? 'none');
  }
);

Then(/^its rating may (?<not>not )?rank it$/u, function itsRatingMayRankIt(this: ReviewsWorld, not: string | null | undefined) {
  assert.equal(ratedOf(this.view)?.ranks, (not ?? '') === '');
});
