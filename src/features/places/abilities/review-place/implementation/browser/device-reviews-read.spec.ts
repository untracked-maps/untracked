import { IDBFactory } from 'fake-indexeddb';
import { firstValueFrom, Observable } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Review } from '../../domain/review-place';
import { deviceReviews } from './device-reviews';

const PHOTO = 'data:image/jpeg;base64,/9j/2wBD';

const REVIEW: Review = {
  author: { name: 'Merle du parc' },
  datePublished: '2026-11-30',
  image: [PHOTO],
  reviewBody: 'Service lent.',
  reviewRating: { ratingValue: 2 }
};

const stored = (factory: IDBFactory, value: unknown): Promise<void> =>
  firstValueFrom(
    new Observable<void>((subscriber) => {
      const request = factory.open('untracked-reviews', 1);
      request.addEventListener('upgradeneeded', () => {
        request.result.createObjectStore('reviews').put(value, 'cafe');
      });
      request.addEventListener('success', () => {
        request.result.close();
        subscriber.next();
      });
    })
  );

const readBack = async (value: unknown): Promise<Review | undefined> => {
  const factory = new IDBFactory();
  await stored(factory, value);
  return firstValueFrom(deviceReviews(factory).yours('cafe'));
};

const keysOf = (review: Review | undefined): readonly string[] => Object.keys(review ?? { missing: true });

describe('a kept review read back', () => {
  it('is the review kept', async () => {
    expect(await readBack(REVIEW)).toEqual(REVIEW);
  });
  it.each([
    { field: 'a rating of 6', value: { ...REVIEW, reviewRating: { ratingValue: 6 } } },
    { field: 'a rating of 0', value: { ...REVIEW, reviewRating: { ratingValue: 0 } } },
    { field: 'a rating that is not a number', value: { ...REVIEW, reviewRating: { ratingValue: '4' } } },
    { field: 'no rating', value: { ...REVIEW, reviewRating: null } },
    { field: 'a day that is not one', value: { ...REVIEW, datePublished: 'hier' } },
    { field: 'a day after something else', value: { ...REVIEW, datePublished: 'le 2026-12-17' } },
    { field: 'a day before something else', value: { ...REVIEW, datePublished: '2026-12-17 au soir' } },
    { field: 'a day that is not text', value: { ...REVIEW, datePublished: 20_261_217 } },
    { field: 'nothing kept', value: null }
  ])('is dropped with $field', async ({ value }) => {
    expect(await readBack(value)).toBeUndefined();
  });
  it.each([
    { field: 'a text too long', value: { ...REVIEW, reviewBody: 'a'.repeat(1001) }, left: 'reviewBody' },
    { field: 'an empty text', value: { ...REVIEW, reviewBody: '' }, left: 'reviewBody' },
    { field: 'a nickname too long', value: { ...REVIEW, author: { name: 'b'.repeat(41) } }, left: 'author' },
    { field: 'no author', value: { ...REVIEW, author: null }, left: 'author' },
    { field: 'photos that are not a list', value: { ...REVIEW, image: PHOTO }, left: 'image' }
  ])('leaves out $field', async ({ value, left }) => {
    expect(keysOf(await readBack(value))).not.toContain(left);
  });
  it('keeps a text, a nickname and photos at their limits', async () => {
    const review: Review = {
      ...REVIEW,
      reviewBody: 'a'.repeat(1000),
      author: { name: 'b'.repeat(40) },
      image: [PHOTO, PHOTO, PHOTO, PHOTO]
    };
    expect(await readBack(review)).toEqual(review);
  });
  it('keeps four photos at most', async () => {
    expect((await readBack({ ...REVIEW, image: [PHOTO, PHOTO, PHOTO, PHOTO, PHOTO] }))?.image).toHaveLength(4);
  });
  it.each([
    { field: 'a photo of the site', photo: 'photos/cafe-01.svg' },
    { field: 'a photo after something else', photo: `see ${PHOTO}` },
    { field: 'a photo before something else', photo: `${PHOTO}!` },
    { field: 'a photo that is not text', photo: [PHOTO] }
  ])('keeps only the photos taken, without $field', async ({ photo }) => {
    expect((await readBack({ ...REVIEW, image: [photo, PHOTO] }))?.image).toEqual([PHOTO]);
  });
});
