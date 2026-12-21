import { IDBFactory } from 'fake-indexeddb';
import { firstValueFrom, lastValueFrom, Observable } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Review } from '../../domain/review-place';
import { deviceReviews, type KeptReview } from './device-reviews';

const REVIEW: Review = { reviewRating: { ratingValue: 3 }, datePublished: '2026-12-21' };

const storedAs = (factory: IDBFactory, version: number, values: readonly (readonly [IDBValidKey, unknown])[]): Promise<void> =>
  firstValueFrom(
    new Observable<void>((subscriber) => {
      const request = factory.open('untracked-reviews', version);
      request.addEventListener('upgradeneeded', () => {
        values.reduce((store, [key, value]) => {
          store.put(value, key);
          return store;
        }, request.result.createObjectStore('reviews'));
      });
      request.addEventListener('success', () => {
        request.result.close();
        subscriber.next();
      });
    })
  );

const keptIn = async (
  version: number,
  values: readonly (readonly [IDBValidKey, unknown])[]
): Promise<readonly KeptReview[]> => {
  const factory = new IDBFactory();
  await storedAs(factory, version, values);
  return firstValueFrom(deviceReviews(factory).kept());
};

describe('every review kept on the device', () => {
  it('lists each place reviewed with its review', async () => {
    const factory = new IDBFactory();
    const reviews = deviceReviews(factory);
    await lastValueFrom(reviews.publishReview('cafe-b', REVIEW));
    await lastValueFrom(reviews.publishReview('cafe-a', { ...REVIEW, reviewRating: { ratingValue: 5 } }));
    expect(await firstValueFrom(reviews.kept())).toStrictEqual([
      { id: 'cafe-a', review: { ...REVIEW, reviewRating: { ratingValue: 5 } } },
      { id: 'cafe-b', review: REVIEW }
    ]);
  });

  it('leaves out a review it cannot read', async () => {
    expect(
      await keptIn(1, [
        ['cafe-a', { reviewRating: { ratingValue: 9 } }],
        ['cafe-b', REVIEW]
      ])
    ).toStrictEqual([{ id: 'cafe-b', review: REVIEW }]);
  });

  it('leaves out a review kept under a key that names no place', async () => {
    expect(await keptIn(1, [[7, REVIEW]])).toStrictEqual([]);
  });

  it('is none when the device keeps its reviews otherwise', async () => {
    expect(await keptIn(2, [['cafe-a', REVIEW]])).toStrictEqual([]);
  });

  it('lets the store go once read', async () => {
    const factory = new IDBFactory();
    await firstValueFrom(deviceReviews(factory).kept());
    const request = factory.deleteDatabase('untracked-reviews');
    const ended = await new Promise<string>((done) => {
      request.addEventListener('success', () => done('deleted'));
      request.addEventListener('blocked', () => done('still open'));
    });
    expect(ended).toBe('deleted');
  });

  it('is none in a browser that keeps nothing', async () => {
    expect(await firstValueFrom(deviceReviews(undefined).kept())).toStrictEqual([]);
  });
});
