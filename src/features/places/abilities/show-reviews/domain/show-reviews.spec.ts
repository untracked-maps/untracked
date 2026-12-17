import { lastValueFrom, type Observable, of, Subject, throwError, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Review, type Reviewed, type ReviewsView, showReviews } from './show-reviews';

type Place = { readonly id: string };

const CAFE: Place = { id: 'cafe' };

const reviewOf = (ratingValue: number, datePublished: string, more: Partial<Review> = {}): Review => ({
  reviewRating: { ratingValue },
  datePublished,
  ...more
});

const reviewedOf = (review: readonly Review[], ratingValue = 4, reviewCount = review.length): Reviewed => ({
  aggregateRating: { ratingValue, reviewCount },
  review
});

const answering = (reviewed: Reviewed) => (): Observable<Reviewed> => of(reviewed);

const lastView = (reviewed: Reviewed, ...opened: readonly (Place | undefined)[]): Promise<ReviewsView> =>
  lastValueFrom(showReviews({ loadReviews: answering(reviewed) })({ opened: of(...opened) }));

const recording = (): { readonly asked: string[]; readonly loadReviews: (place: Place) => Observable<Reviewed> } => {
  const asked: string[] = [];
  return {
    asked,
    loadReviews: ({ id }: Place): Observable<Reviewed> => {
      asked.push(id);
      return of(reviewedOf([reviewOf(5, '2026-11-02')]));
    }
  };
};

describe('the reviews of a place', () => {
  it('give every field of a review', async () => {
    expect(
      await lastView(
        reviewedOf([
          reviewOf(4, '2026-11-02', {
            reviewBody: 'Très bon café.',
            author: { name: 'Héron du canal' },
            image: ['photos/cafe-01.svg']
          })
        ]),
        CAFE
      )
    ).toEqual({
      status: 'rated',
      id: 'cafe',
      average: 4,
      count: 1,
      ranks: false,
      reviews: [
        { rating: 4, published: '2026-11-02', text: 'Très bon café.', author: 'Héron du canal', photos: ['photos/cafe-01.svg'] }
      ],
      invitation: 'section'
    });
  });
  it('leave out what a review does not give', async () => {
    const view = await lastView(reviewedOf([reviewOf(3, '2026-11-02')]), CAFE);
    expect(view.status === 'rated' ? view.reviews : []).toStrictEqual([{ rating: 3, published: '2026-11-02', photos: [] }]);
  });
  it.each([
    'https://images.example/photo.jpg',
    '//cdn.example/photo.jpg',
    '/photos/cafe-01.svg',
    'cafe-01.svg',
    'photos/cafe-01.svg?'
  ])('leave out a photo %j that is not of the site', async (path) => {
    const view = await lastView(reviewedOf([reviewOf(3, '2026-11-02', { image: [path] })]), CAFE);
    expect(view.status === 'rated' ? view.reviews.flatMap(({ photos }) => photos) : ['none']).toEqual([]);
  });
  it('keep a photo in a folder of a folder', async () => {
    const view = await lastView(reviewedOf([reviewOf(3, '2026-11-02', { image: ['photos/paris/cafe-01.svg'] })]), CAFE);
    expect(view.status === 'rated' ? view.reviews.flatMap(({ photos }) => photos) : []).toEqual(['photos/paris/cafe-01.svg']);
  });
  it('come newest first', async () => {
    const view = await lastView(
      reviewedOf([reviewOf(2, '2026-03-01'), reviewOf(4, '2026-11-02'), reviewOf(3, '2026-07-14')]),
      CAFE
    );
    expect(view.status === 'rated' ? view.reviews.map(({ published }) => published) : []).toEqual([
      '2026-11-02',
      '2026-07-14',
      '2026-03-01'
    ]);
  });
  it.each([
    { count: 2, ranks: false },
    { count: 3, ranks: true },
    { count: 12, ranks: true }
  ])('may rank the place from 3 reviews: $count reviews rank it $ranks', async ({ count, ranks }) => {
    const view = await lastView(reviewedOf([reviewOf(5, '2026-11-02')], 5, count), CAFE);
    expect(view.status === 'rated' && view.ranks).toBe(ranks);
  });
});

describe('no review', () => {
  it('invites to be the first when the service counts none', async () => {
    expect(await lastView(reviewedOf([], 0, 0), CAFE)).toEqual({ status: 'unrated', id: 'cafe', invitation: 'section' });
  });
  it('is shown when the service does not answer', async () => {
    const loadReviews = (): Observable<Reviewed> => throwError(() => new Error('down'));
    expect(await lastValueFrom(showReviews({ loadReviews })({ opened: of(CAFE) }))).toEqual({ status: 'none' });
  });
  it('is shown once the sheet closes', async () => {
    expect(await lastView(reviewedOf([reviewOf(5, '2026-11-02')]), CAFE, undefined)).toEqual({ status: 'none' });
  });
  it('is shown once, however often nothing is open', async () => {
    const views = await lastValueFrom(
      showReviews({ loadReviews: answering(reviewedOf([])) })({ opened: of(undefined, undefined) }).pipe(toArray())
    );
    expect(views).toEqual([{ status: 'none' }]);
  });
});

describe('the reviews of an opened place', () => {
  it('are none until the service answers', () => {
    const answers = new Subject<Reviewed>();
    const views: ReviewsView[] = [];
    showReviews({ loadReviews: () => answers })({ opened: of(CAFE) }).subscribe((view) => {
      views.push(view);
    });
    answers.next(reviewedOf([], 0, 0));
    answers.next(reviewedOf([reviewOf(5, '2026-11-02')]));
    expect(views.map(({ status }) => status)).toEqual(['none', 'unrated', 'rated']);
  });
  it('are asked once while the same place stays open', async () => {
    const { asked, loadReviews } = recording();
    await lastValueFrom(showReviews({ loadReviews })({ opened: of(CAFE, CAFE) }));
    expect(asked).toEqual(['cafe']);
  });
  it('are asked again for another place', async () => {
    const { asked, loadReviews } = recording();
    await lastValueFrom(showReviews({ loadReviews })({ opened: of(CAFE, { id: 'bar' }) }));
    expect(asked).toEqual(['cafe', 'bar']);
  });
  it('let go of the opened place once nobody looks', () => {
    const opened = new Subject<Place | undefined>();
    showReviews({ loadReviews: answering(reviewedOf([])) })({ opened })
      .subscribe()
      .unsubscribe();
    expect(opened.observed).toBe(false);
  });
  it('are asked once for every reader', () => {
    const { asked, loadReviews } = recording();
    const opened = new Subject<Place | undefined>();
    const shared = showReviews({ loadReviews })({ opened });
    shared.subscribe();
    shared.subscribe();
    opened.next(CAFE);
    expect(asked).toEqual(['cafe']);
  });
});
