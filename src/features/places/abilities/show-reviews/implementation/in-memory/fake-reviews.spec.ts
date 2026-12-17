import { firstValueFrom, lastValueFrom, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Review, Reviewed, ReviewedPlace } from '../../domain/show-reviews';
import { fakeReviews } from './fake-reviews';
import TEXTS from './review-texts.json' with { type: 'json' };

const NOW = Date.parse('2026-12-17T12:00:00Z');

const PLACES = 1000;

const load = fakeReviews({ now: () => NOW, failingAt: ['closed-cafe'] });

const CAFE_PHOTO = /^photos\/cafe-(?:0[1-9]|1[0-2])\.svg$/u;

const OTHER_PHOTO = /^photos\/none-(?:0[1-9]|1[0-2])\.svg$/u;

const placeOf = (index: number, family: string | undefined): ReviewedPlace =>
  family === undefined ? { id: `paris-${index}` } : { id: `paris-${index}`, family };

const everyPlace = (family: string | undefined): Promise<readonly Reviewed[]> =>
  Promise.all(Array.from({ length: PLACES }, (_, index) => firstValueFrom(load(placeOf(index, family)))));

const reviewedPlaces = async (family: string | undefined): Promise<readonly Reviewed[]> =>
  (await everyPlace(family)).filter(({ aggregateRating }) => aggregateRating.reviewCount > 0);

const everyReview = async (family: string | undefined): Promise<readonly Review[]> =>
  (await reviewedPlaces(family)).flatMap(({ review }) => review);

const shareOf = async (holds: (review: Review) => boolean): Promise<number> => {
  const reviews = await everyReview('cafe');
  return reviews.filter(holds).length / reviews.length;
};

const ratedShare = async (rating: number): Promise<number> =>
  shareOf(({ reviewRating }) => reviewRating.ratingValue === rating);

const textsOf = (rating: number): readonly string[] => {
  if (rating >= 4) {
    return TEXTS.good;
  }
  return rating === 3 ? TEXTS.fair : TEXTS.poor;
};

describe('the fake review service', () => {
  it('reviews about a third of the places', async () => {
    expect((await reviewedPlaces('cafe')).length / PLACES).toBeCloseTo(0.35, 1);
  });
  it('reviews no station', async () => {
    expect(await firstValueFrom(load({ id: 'paris-1', kind: 'station' }))).toEqual({
      aggregateRating: { ratingValue: 0, reviewCount: 0 },
      review: []
    });
  });
  it('fails for the places it is told to fail for', async () => {
    await expect(firstValueFrom(load({ id: 'closed-cafe' }))).rejects.toThrow('The fake review service fails');
  });
  it('gives the same reviews every time it is asked', async () => {
    expect(await lastValueFrom(load(placeOf(7, 'cafe')).pipe(toArray()))).toEqual([
      await firstValueFrom(load(placeOf(7, 'cafe')))
    ]);
  });
});

describe('the reviews of the fake service', () => {
  it('gives from 1 to 8 reviews to a place, most often few', async () => {
    const counts = (await reviewedPlaces('cafe')).map(({ aggregateRating }) => aggregateRating.reviewCount);
    expect([
      Math.min(...counts),
      Math.max(...counts),
      counts.filter((count) => count <= 2).length / counts.length > 0.4
    ]).toEqual([1, 8, true]);
  });
  it('counts the reviews it gives', async () => {
    expect(
      (await reviewedPlaces('cafe')).every(({ aggregateRating, review }) => aggregateRating.reviewCount === review.length)
    ).toBe(true);
  });
  it('averages the ratings it gives', async () => {
    const { aggregateRating, review } = (await reviewedPlaces('cafe')).find((reviewed) => reviewed.review.length > 2) ?? {
      aggregateRating: { ratingValue: 0 },
      review: []
    };
    expect(aggregateRating.ratingValue).toBe(
      review.reduce((sum, { reviewRating }) => sum + reviewRating.ratingValue, 0) / review.length
    );
  });
  it.each([
    { rating: 1, share: 0 },
    { rating: 2, share: 0.06 },
    { rating: 3, share: 0.21 },
    { rating: 4, share: 0.46 },
    { rating: 5, share: 0.3 }
  ])('rates $rating out of 5 about $share of the reviews', async ({ rating, share }) => {
    expect(await ratedShare(rating)).toBeCloseTo(share, 1);
  });
});

describe('the fields of a fake review', () => {
  it.each([
    { what: 'a text', share: 0.7, holds: ({ reviewBody }: Review): boolean => reviewBody !== undefined },
    { what: 'an author', share: 0.75, holds: ({ author }: Review): boolean => author !== undefined },
    { what: 'photos', share: 0.15, holds: ({ image }: Review): boolean => image !== undefined }
  ])('gives $what to about $share of the reviews', async ({ share, holds }) => {
    expect(await shareOf(holds)).toBeCloseTo(share, 1);
  });
  it('writes a text that matches the rating', async () => {
    expect(
      (await everyReview('cafe')).every(
        ({ reviewBody, reviewRating }) => reviewBody === undefined || textsOf(reviewRating.ratingValue).includes(reviewBody)
      )
    ).toBe(true);
  });
  it('names its authors after an animal and a place', async () => {
    const names = new Set((await everyReview('cafe')).flatMap(({ author }) => (author === undefined ? [] : [author.name])));
    expect(names).toEqual(new Set(TEXTS.animals.flatMap((animal) => TEXTS.places.map((place) => `${animal} ${place}`))));
  });
  it('dates its reviews over the last two years, by day', async () => {
    const dates = (await everyReview('cafe')).map(({ datePublished }) => datePublished).toSorted();
    expect([dates[0], dates.at(-1), new Set(dates).size > 300]).toEqual(['2024-12-18', '2026-12-17', true]);
  });
});

describe('the photos of a fake review', () => {
  it('shows one or two photos of the family of the place', async () => {
    const photos = new Set((await everyReview('cafe')).map(({ image = [] }) => image.length));
    expect(photos).toEqual(new Set([0, 1, 2]));
  });
  it.each([
    { family: 'cafe', folder: CAFE_PHOTO },
    { family: 'school', folder: OTHER_PHOTO },
    { family: undefined, folder: OTHER_PHOTO }
  ])('shows photos of family $family', async ({ family, folder }) => {
    const paths = (await everyReview(family)).flatMap(({ image = [] }) => image);
    expect(paths.every((path) => folder.test(path))).toBe(true);
  });
  it('shows the twelve shades of a family', async () => {
    expect(new Set((await everyReview('cafe')).flatMap(({ image = [] }) => image)).size).toBe(12);
  });
  it('shows two photos of the same review in a row', async () => {
    const pairs = (await everyReview('cafe')).flatMap(({ image = [] }) => (image.length === 2 ? [image] : []));
    expect(
      pairs.every(([first = '', second = '']) => Number(second.slice(-6, -4)) % 12 === (Number(first.slice(-6, -4)) + 1) % 12)
    ).toBe(true);
  });
});
