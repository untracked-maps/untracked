import { firstValueFrom, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { LoadReviews, Review } from '../../domain/show-reviews';
import { fakeReviews } from './fake-reviews';

const YOURS: Review = { reviewRating: { ratingValue: 5 }, datePublished: '2026-12-17', reviewBody: 'Parfait.' };

const loadWith = (yours: Review | undefined): LoadReviews =>
  fakeReviews({
    now: () => Date.parse('2026-12-17T12:00:00Z'),
    failingAt: [],
    yours: (id: string): Observable<Review | undefined> => of(id === 'paris-47' ? yours : undefined)
  });

describe("the visitor's review in the fake service", () => {
  it('counts in the average and the number of reviews', async () => {
    expect((await firstValueFrom(loadWith(YOURS)({ id: 'paris-47', family: 'cafe' }))).aggregateRating).toEqual({
      ratingValue: 3.8,
      reviewCount: 5
    });
  });
  it('stands apart from the other reviews', async () => {
    const reviewed = await firstValueFrom(loadWith(YOURS)({ id: 'paris-47', family: 'cafe' }));
    expect([reviewed.yours, reviewed.review.length]).toEqual([YOURS, 4]);
  });
  it('is the only review of a place nobody else reviewed', async () => {
    expect(await firstValueFrom(loadWith(YOURS)({ id: 'paris-47', kind: 'station' }))).toEqual({
      aggregateRating: { ratingValue: 5, reviewCount: 1 },
      review: [],
      yours: YOURS
    });
  });
  it('is left out for another place', async () => {
    expect('yours' in (await firstValueFrom(loadWith(YOURS)({ id: 'paris-48', family: 'cafe' })))).toBe(false);
  });
  it('leaves the reviews as they are without one', async () => {
    expect((await firstValueFrom(loadWith(undefined)({ id: 'paris-47', family: 'cafe' }))).aggregateRating).toEqual({
      ratingValue: 3.5,
      reviewCount: 4
    });
  });
});
