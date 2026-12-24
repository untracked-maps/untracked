import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { concat, lastValueFrom, map, type Observable, of, Subject, throwError, timer } from 'rxjs';
import { type Ask, type Draft, type Review, type Reviewing, reviewPlace } from './domain/review-place';

type ReviewWorld = World & {
  draft?: Draft;
  today?: string;
  refusing?: boolean;
  kept?: Review | undefined;
  asked?: number;
  reviewing?: Reviewing;
};

const PLACE = 'cafe-des-lilas';

const PHOTO = 'data:image/jpeg;base64,/9j/';

const AFTER_SENDING = 10;

const draftOf = (world: ReviewWorld): Draft => world.draft ?? { rating: 0, text: '', author: '', photos: [] };

type Served = Parameters<typeof reviewPlace>[0];

const REMOVING: Ask = { kind: 'remove', id: PLACE };

const servedBy = (world: ReviewWorld, delay: number): Served => ({
  publishReview: (_id: string, review: Review): Observable<unknown> => {
    world.asked = (world.asked ?? 0) + 1;
    world.kept = review;
    return world.refusing === true ? throwError(() => new Error('The review service refuses reviews.')) : timer(delay);
  },
  removeReview: (): Observable<unknown> => {
    world.kept = undefined;
    return of(undefined);
  },
  today: (): string => world.today ?? '2026-12-17'
});

const sent = async (world: ReviewWorld, asks: readonly Ask[], delay = 0): Promise<void> => {
  world.kept = undefined;
  world.reviewing = await lastValueFrom(reviewPlace(servedBy(world, delay))({ asked: of(...asks) }));
};

const publishing = (world: ReviewWorld): Ask => ({ kind: 'publish', id: PLACE, draft: draftOf(world) });

Given(/^the visitor rates the place (?<stars>\d) stars$/u, function theVisitorRates(this: ReviewWorld, stars: string) {
  this.draft = { ...draftOf(this), rating: Number(stars) };
});

Given('the visitor writes {string}', function theVisitorWrites(this: ReviewWorld, text: string) {
  this.draft = { ...draftOf(this), text };
});

Given('the visitor signs {string}', function theVisitorSigns(this: ReviewWorld, author: string) {
  this.draft = { ...draftOf(this), author };
});

Given(/^the visitor writes (?<count>\d+) characters$/u, function theVisitorWritesCharacters(this: ReviewWorld, count: string) {
  this.draft = { ...draftOf(this), text: 'a'.repeat(Number(count)) };
});

Given(/^the visitor signs with (?<count>\d+) characters$/u, function theVisitorSignsWith(this: ReviewWorld, count: string) {
  this.draft = { ...draftOf(this), author: 'b'.repeat(Number(count)) };
});

Given(/^the visitor adds (?<count>\d+) photos$/u, function theVisitorAddsPhotos(this: ReviewWorld, count: string) {
  this.draft = { ...draftOf(this), photos: Array.from({ length: Number(count) }, (_, index) => `${PHOTO}${index}`) };
});

Given(
  /^the visitor adds the same photo (?<count>\d+) times$/u,
  function theVisitorAddsTheSame(this: ReviewWorld, count: string) {
    this.draft = { ...draftOf(this), photos: Array.from({ length: Number(count) }, () => PHOTO) };
  }
);

Given(/^the day is (?<day>\S+)$/u, function theDayIs(this: ReviewWorld, day: string) {
  this.today = day;
});

Given('the review service refuses reviews', function theReviewServiceRefuses(this: ReviewWorld) {
  this.refusing = true;
});

When('the visitor publishes their review', async function theVisitorPublishes(this: ReviewWorld) {
  await sent(this, [publishing(this)]);
});

When('the visitor publishes their review twice while it is sent', async function theVisitorPublishesTwice(this: ReviewWorld) {
  const asked = new Subject<Ask>();
  const done = lastValueFrom(reviewPlace(servedBy(this, 1))({ asked }));
  asked.next(publishing(this));
  asked.next(publishing(this));
  asked.complete();
  this.reviewing = await done;
});

When('the visitor publishes their review, then removes it', async function theVisitorRemoves(this: ReviewWorld) {
  this.reviewing = await lastValueFrom(
    reviewPlace(servedBy(this, 0))({
      asked: concat(of(publishing(this)), timer(AFTER_SENDING).pipe(map(() => REMOVING)))
    })
  );
});

Then(/^the service keeps a review rated (?<rating>\d)$/u, function theServiceKeepsRated(this: ReviewWorld, rating: string) {
  assert.equal(this.kept?.reviewRating.ratingValue, Number(rating));
});

Then('the service keeps no review', function theServiceKeepsNoReview(this: ReviewWorld) {
  assert.equal(this.kept, undefined);
});

Then('the service keeps a review saying {string}', function theServiceKeepsSaying(this: ReviewWorld, text: string) {
  assert.equal(this.kept?.reviewBody, text);
});

Then('the service keeps a review without text', function theServiceKeepsWithoutText(this: ReviewWorld) {
  assert.equal(this.kept !== undefined && !('reviewBody' in this.kept), true);
});

Then('the review is signed {string}', function theReviewIsSigned(this: ReviewWorld, name: string) {
  assert.equal(this.kept?.author?.name, name);
});

Then('the review is signed by nobody', function theReviewIsSignedByNobody(this: ReviewWorld) {
  assert.equal(this.kept !== undefined && !('author' in this.kept), true);
});

Then(
  /^the service keeps a review of (?<text>\d+) characters, signed with (?<name>\d+), with (?<photos>\d+) photos$/u,
  function theServiceKeepsLimited(this: ReviewWorld, text: string, name: string, photos: string) {
    assert.deepEqual(
      [this.kept?.reviewBody?.length, this.kept?.author?.name.length, this.kept?.image?.length],
      [Number(text), Number(name), Number(photos)]
    );
  }
);

Then(
  /^the service keeps a review with (?<photos>\d+) photo$/u,
  function theServiceKeepsPhotos(this: ReviewWorld, photos: string) {
    assert.equal(this.kept?.image?.length, Number(photos));
  }
);

Then('the service keeps a review published on {word}', function theServiceKeepsDated(this: ReviewWorld, day: string) {
  assert.equal(this.kept?.datePublished, day);
});

Then('the service is asked once', function theServiceIsAskedOnce(this: ReviewWorld) {
  assert.equal(this.asked, 1);
});

Then('the sending failed', function theSendingFailed(this: ReviewWorld) {
  assert.deepEqual(this.reviewing, { status: 'failed', kind: 'publish' });
});
