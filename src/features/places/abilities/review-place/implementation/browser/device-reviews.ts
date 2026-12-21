import { catchError, defer, finalize, first, fromEvent, map, merge, type Observable, of, switchMap, throwError } from 'rxjs';
import {
  LONGEST_NICKNAME,
  LONGEST_TEXT,
  MOST_PHOTOS,
  type PublishReview,
  publishable,
  type RemoveReview,
  type Review
} from '../../domain/review-place';

type KeptReview = {
  readonly id: string;
  readonly review: Review;
};

type DeviceReviews = {
  readonly yours: (id: string) => Observable<Review | undefined>;
  readonly kept: () => Observable<readonly KeptReview[]>;
  readonly publishReview: PublishReview;
  readonly removeReview: RemoveReview;
};

type Fields = Readonly<Partial<Record<string, unknown>>>;

const DATABASE = 'untracked-reviews';

const STORE = 'reviews';

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

const TAKEN_PHOTO = /^data:image\/jpeg;base64,[a-z0-9+/]+={0,2}$/iu;

const NO_DEVICE_STORE = 'This browser keeps no review on the device.';

const NOT_KEPT = 'The device did not keep the review.';

const fieldsOf = (value: unknown): Fields => Object.fromEntries(Object.entries(value ?? {}));

const textOf = (value: unknown, longest: number): string | undefined =>
  typeof value === 'string' && value !== '' && value.length <= longest ? value : undefined;

const isTakenPhoto = (photo: unknown): photo is string => typeof photo === 'string' && TAKEN_PHOTO.test(photo);

const photosOf = (value: unknown): readonly string[] =>
  Array.isArray(value) ? value.filter(isTakenPhoto).slice(0, MOST_PHOTOS) : [];

const reviewOf = (value: unknown): Review | undefined => {
  const { reviewRating, datePublished, reviewBody, author, image } = fieldsOf(value);
  const { ratingValue } = fieldsOf(reviewRating);
  const rating = typeof ratingValue === 'number' ? ratingValue : 0;
  if (!publishable({ rating }) || typeof datePublished !== 'string' || !DAY.test(datePublished)) {
    return undefined;
  }
  const body = textOf(reviewBody, LONGEST_TEXT);
  const name = textOf(fieldsOf(author)['name'], LONGEST_NICKNAME);
  const photos = photosOf(image);
  return {
    reviewRating: { ratingValue: rating },
    datePublished,
    ...(body === undefined ? {} : { reviewBody: body }),
    ...(name === undefined ? {} : { author: { name } }),
    ...(photos.length === 0 ? {} : { image: photos })
  };
};

const openedOf = (request: IDBOpenDBRequest): Observable<IDBDatabase> =>
  merge(
    fromEvent(request, 'success').pipe(map(() => request.result)),
    fromEvent(request, 'error').pipe(switchMap(() => throwError(() => request.error)))
  ).pipe(first());

const databaseOf = (factory: IDBFactory): Observable<IDBDatabase> =>
  defer(() => {
    const request = factory.open(DATABASE, 1);
    request.addEventListener('upgradeneeded', () => request.result.createObjectStore(STORE));
    return openedOf(request);
  });

const completed = <Answer>(transaction: IDBTransaction, request: IDBRequest<Answer>): Observable<Answer> =>
  merge(
    fromEvent(transaction, 'complete').pipe(map(() => request.result)),
    fromEvent(transaction, 'abort').pipe(switchMap(() => throwError(() => new Error(NOT_KEPT))))
  ).pipe(first());

const doneIn = <Answer>(
  factory: IDBFactory | undefined,
  mode: IDBTransactionMode,
  act: (store: IDBObjectStore) => IDBRequest<Answer>
): Observable<Answer> =>
  factory === undefined
    ? throwError(() => new Error(NO_DEVICE_STORE))
    : databaseOf(factory).pipe(
        switchMap((database) => {
          const transaction = database.transaction(STORE, mode);
          return completed(transaction, act(transaction.objectStore(STORE))).pipe(finalize(() => database.close()));
        })
      );

const keptOf = (keys: readonly IDBValidKey[], values: readonly unknown[]): readonly KeptReview[] =>
  keys.flatMap((id, index) => {
    const review = reviewOf(values[index]);
    return typeof id === 'string' && review !== undefined ? [{ id, review }] : [];
  });

const everyReviewIn = (factory: IDBFactory | undefined): Observable<readonly KeptReview[]> =>
  factory === undefined
    ? of([])
    : databaseOf(factory).pipe(
        switchMap((database) => {
          const transaction = database.transaction(STORE, 'readonly');
          const store = transaction.objectStore(STORE);
          const keys = store.getAllKeys();
          return completed(transaction, store.getAll()).pipe(
            map((values) => keptOf(keys.result, values)),
            finalize(() => database.close())
          );
        }),
        catchError(() => of([]))
      );

const deviceReviews = (factory: IDBFactory | undefined): DeviceReviews => ({
  yours: (id) =>
    doneIn<unknown>(factory, 'readonly', (store) => store.get(id)).pipe(
      map(reviewOf),
      catchError(() => of(undefined))
    ),
  kept: () => everyReviewIn(factory),
  publishReview: (id, review) => doneIn(factory, 'readwrite', (store) => store.put(review, id)),
  removeReview: (id) => doneIn(factory, 'readwrite', (store) => store.delete(id))
});

export { deviceReviews, type KeptReview };
