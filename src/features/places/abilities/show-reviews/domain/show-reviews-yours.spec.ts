import { lastValueFrom, map, type Observable, of, Subject, take, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Review, type Reviewed, type ReviewsView, showReviews } from './show-reviews';

const CAFE = { id: 'cafe', coordinates: { longitude: 2.35, latitude: 48.85 } };

const METRES_PER_DEGREE = 111_195.08;

const away = (metres: number | undefined): { readonly longitude: number; readonly latitude: number } | undefined =>
  metres === undefined ? undefined : { longitude: 2.35, latitude: 48.85 + metres / METRES_PER_DEGREE };

const PHOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

const OTHERS: readonly Review[] = [{ reviewRating: { ratingValue: 5 }, datePublished: '2026-11-02' }];

const YOURS: Review = {
  reviewRating: { ratingValue: 4 },
  datePublished: '2026-12-17',
  reviewBody: 'Très bon café.',
  author: { name: 'Héron du canal' },
  image: [PHOTO]
};

const reviewedOf = (count: number, yours?: Review): Reviewed => ({
  aggregateRating: { ratingValue: 4.5, reviewCount: count },
  review: count > 0 ? OTHERS : [],
  ...(yours === undefined ? {} : { yours })
});

const viewAt = (reviewed: Reviewed, ...distance: readonly (number | undefined)[]): Promise<ReviewsView> =>
  lastValueFrom(showReviews({ loadReviews: () => of(reviewed) })({ opened: of(CAFE), position: of(...distance.map(away)) }));

const invitationOf = (view: ReviewsView): string => (view.status === 'none' ? 'no view' : view.invitation);

describe("the visitor's own review", () => {
  it('stands apart from the other reviews', async () => {
    const view = await viewAt(reviewedOf(2, YOURS));
    expect(view.status === 'rated' ? view.yours : undefined).toEqual({
      rating: 4,
      published: '2026-12-17',
      text: 'Très bon café.',
      author: 'Héron du canal',
      photos: [PHOTO]
    });
  });
  it('is not among the other reviews', async () => {
    const view = await viewAt(reviewedOf(2, YOURS));
    expect(view.status === 'rated' ? view.reviews.map(({ published }) => published) : []).toEqual(['2026-11-02']);
  });
  it.each([
    'photos/cafe-01.svg',
    'data:image/png;base64,iVBORw0KGgo=',
    'data:image/jpeg;base64,<script>',
    ' data:image/jpeg;base64,/9j/',
    'data:image/jpeg;base64,/9j/!'
  ])('leaves out a photo %j the visitor did not take', async (path) => {
    const view = await viewAt(reviewedOf(2, { ...YOURS, image: [path] }));
    expect(view.status === 'rated' ? view.yours?.photos : ['none']).toEqual([]);
  });
  it('shows a photo kept twice once', async () => {
    const view = await viewAt(reviewedOf(2, { ...YOURS, image: [PHOTO, PHOTO] }));
    expect(view.status === 'rated' ? view.yours?.photos : []).toEqual([PHOTO]);
  });
  it('keeps no photo of the visitor among the other reviews', async () => {
    const view = await viewAt({ ...reviewedOf(1), review: [{ ...YOURS, image: [PHOTO] }] });
    expect(view.status === 'rated' ? view.reviews.flatMap(({ photos }) => photos) : ['none']).toEqual([]);
  });
});

describe('the invitation to review', () => {
  it.each([
    { distance: undefined, invitation: 'section' },
    { distance: 100.1, invitation: 'section' },
    { distance: 99.9, invitation: 'nearby' },
    { distance: 0, invitation: 'nearby' }
  ])('stands in the $invitation $distance m away from a reviewed place', async ({ distance, invitation }) => {
    expect(invitationOf(await viewAt(reviewedOf(2), distance))).toBe(invitation);
  });
  it('stands in the section for a place of unknown position', async () => {
    const views = await lastValueFrom(
      showReviews({ loadReviews: () => of(reviewedOf(2)) })({ opened: of({ id: 'cafe' }), position: of(away(0)) })
    );
    expect(invitationOf(views)).toBe('section');
  });
  it('stands on the spot near a place without reviews', async () => {
    expect(await viewAt(reviewedOf(0), 20)).toEqual({ status: 'unrated', id: 'cafe', invitation: 'nearby' });
  });
  it('is gone once the visitor reviewed the place', async () => {
    expect(invitationOf(await viewAt(reviewedOf(2, YOURS), 20))).toBe('none');
  });
  it('waits for no position', async () => {
    const views = await lastValueFrom(
      showReviews({ loadReviews: () => of(reviewedOf(2)) })({ opened: of(CAFE) }).pipe(toArray())
    );
    expect(views.map(invitationOf)).toEqual(['no view', 'section']);
  });
  it('moves only when the visitor crosses the distance', async () => {
    const views = await lastValueFrom(
      showReviews({ loadReviews: () => of(reviewedOf(2)) })({
        opened: of(CAFE),
        position: of(300, 200, 50, 40).pipe(map(away))
      }).pipe(toArray())
    );
    expect(views.map(invitationOf)).toEqual(['no view', 'section', 'nearby']);
  });
});

describe('the reviews read again', () => {
  const opening = (changed: Observable<string>): { readonly asked: string[]; readonly views: Observable<ReviewsView> } => {
    const asked: string[] = [];
    const loadReviews = ({ id }: { readonly id: string }): Observable<Reviewed> => {
      asked.push(id);
      return of(reviewedOf(asked.length));
    };
    return { asked, views: showReviews({ loadReviews })({ opened: of(CAFE), changed }) };
  };
  it('are read again when the reviews of the open place change', async () => {
    const changed = new Subject<string>();
    const { views } = opening(changed);
    const last = lastValueFrom(views.pipe(take(3)));
    changed.next('cafe');
    const view = await last;
    expect(view.status === 'rated' ? view.count : 0).toBe(2);
  });
  it('are not read again when the reviews of another place change', () => {
    const changed = new Subject<string>();
    const { asked, views } = opening(changed);
    views.subscribe();
    changed.next('bar');
    expect(asked).toEqual(['cafe']);
  });
  it('keep showing the reviews while they are read again', async () => {
    const changed = new Subject<string>();
    const { views } = opening(changed);
    const all = lastValueFrom(views.pipe(take(3), toArray()));
    changed.next('cafe');
    expect((await all).map(({ status }) => status)).toEqual(['none', 'rated', 'rated']);
  });
});
