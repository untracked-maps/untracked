import { IDBFactory } from 'fake-indexeddb';
import { firstValueFrom, lastValueFrom, Observable } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Review } from '../../domain/review-place';
import { deviceReviews } from './device-reviews';

const PHOTO = 'data:image/jpeg;base64,/9j/4A==';

const REVIEW: Review = {
  reviewRating: { ratingValue: 4 },
  datePublished: '2026-12-17',
  reviewBody: 'Très bon café.',
  author: { name: 'Héron du canal' },
  image: [PHOTO]
};

const keptAfter = async (factory: IDBFactory, review: Review): Promise<Review | undefined> => {
  const reviews = deviceReviews(factory);
  await lastValueFrom(reviews.publishReview('cafe', review));
  return firstValueFrom(reviews.yours('cafe'));
};

const prepared = (factory: IDBFactory, version: number, unique: boolean): Promise<void> =>
  firstValueFrom(
    new Observable<void>((subscriber) => {
      const request = factory.open('untracked-reviews', version);
      request.addEventListener('upgradeneeded', () => {
        const store = request.result.createObjectStore('reviews');
        if (unique) {
          store.createIndex('day', 'datePublished', { unique });
        }
      });
      request.addEventListener('success', () => {
        request.result.close();
        subscriber.next();
      });
    })
  );

const deletion = (factory: IDBFactory): Promise<string> =>
  new Promise((resolve) => {
    const request = factory.deleteDatabase('untracked-reviews');
    request.addEventListener('blocked', () => resolve('blocked'));
    request.addEventListener('success', () => resolve('success'));
  });

describe('the reviews kept on the device', () => {
  it('hold no review of a place the visitor did not review', async () => {
    expect(await firstValueFrom(deviceReviews(new IDBFactory()).yours('cafe'))).toBeUndefined();
  });
  it("give back the visitor's review once published", async () => {
    expect(await keptAfter(new IDBFactory(), REVIEW)).toEqual(REVIEW);
  });
  it('keep one review per place, the last one', async () => {
    const factory = new IDBFactory();
    await keptAfter(factory, REVIEW);
    expect(await keptAfter(factory, { reviewRating: { ratingValue: 2 }, datePublished: '2026-12-18' })).toEqual({
      reviewRating: { ratingValue: 2 },
      datePublished: '2026-12-18'
    });
  });
  it('keep the review of each place apart', async () => {
    const factory = new IDBFactory();
    await keptAfter(factory, REVIEW);
    expect(await firstValueFrom(deviceReviews(factory).yours('bar'))).toBeUndefined();
  });
  it('close the store once done', async () => {
    const factory = new IDBFactory();
    await keptAfter(factory, REVIEW);
    expect(await deletion(factory)).toBe('success');
  });
  it('forget a removed review', async () => {
    const factory = new IDBFactory();
    await keptAfter(factory, REVIEW);
    await lastValueFrom(deviceReviews(factory).removeReview('cafe'));
    expect(await firstValueFrom(deviceReviews(factory).yours('cafe'))).toBeUndefined();
  });
});

describe('a device that keeps no review', () => {
  it('holds no review without a store', async () => {
    expect(await firstValueFrom(deviceReviews(undefined).yours('cafe'))).toBeUndefined();
  });
  it('refuses a review without a store', async () => {
    await expect(lastValueFrom(deviceReviews(undefined).publishReview('cafe', REVIEW))).rejects.toEqual(
      new Error('This browser keeps no review on the device.')
    );
  });
  it('refuses a review when the store does not open', async () => {
    const factory = new IDBFactory();
    await prepared(factory, 2, false);
    await expect(lastValueFrom(deviceReviews(factory).publishReview('cafe', REVIEW))).rejects.toBeDefined();
  });
  it('refuses a review the store does not keep', async () => {
    const factory = new IDBFactory();
    await prepared(factory, 1, true);
    await lastValueFrom(deviceReviews(factory).publishReview('cafe', REVIEW));
    await expect(lastValueFrom(deviceReviews(factory).publishReview('bar', REVIEW))).rejects.toEqual(
      new Error('The device did not keep the review.')
    );
  });
});
