import {
  catchError,
  concat,
  concatMap,
  endWith,
  exhaustMap,
  filter,
  ignoreElements,
  type Observable,
  of,
  shareReplay,
  startWith
} from 'rxjs';

type Rating = {
  readonly ratingValue: number;
};

type Person = {
  readonly name: string;
};

type Review = {
  readonly reviewRating: Rating;
  readonly datePublished: string;
  readonly reviewBody?: string;
  readonly author?: Person;
  readonly image?: readonly string[];
};

type Draft = {
  readonly rating: number;
  readonly text: string;
  readonly author: string;
  readonly photos: readonly string[];
};

type Ask =
  | { readonly kind: 'publish'; readonly id: string; readonly draft: Draft }
  | { readonly kind: 'remove'; readonly id: string };

type Reviewing =
  | { readonly status: 'idle' }
  | { readonly status: 'sending' }
  | { readonly status: 'published' | 'removed'; readonly id: string }
  | { readonly status: 'failed'; readonly kind: Ask['kind'] };

type PublishReview = (id: string, review: Review) => Observable<unknown>;

type RemoveReview = (id: string) => Observable<unknown>;

type ReviewPlacePorts = {
  readonly publishReview: PublishReview;
  readonly removeReview: RemoveReview;
  readonly today: () => string;
};

type ReviewPlaceInputs = {
  readonly asked: Observable<Ask>;
};

const STARS = 5;

const RATINGS: readonly number[] = Array.from({ length: STARS }, (_, index) => index + 1);

const LONGEST_TEXT = 1000;

const LONGEST_NICKNAME = 40;

const MOST_PHOTOS = 4;

const IDLE: Reviewing = { status: 'idle' };

const SENDING: Reviewing = { status: 'sending' };

const publishable = ({ rating }: Pick<Draft, 'rating'>): boolean => Number.isInteger(rating) && rating >= 1 && rating <= STARS;

const isSendable = (ask: Ask): boolean => ask.kind === 'remove' || publishable(ask.draft);

const written = (text: string, longest: number): string => text.trim().slice(0, longest).trim();

const reviewOf = ({ rating, text, author, photos }: Draft, today: string): Review => {
  const body = written(text, LONGEST_TEXT);
  const name = written(author, LONGEST_NICKNAME);
  const image = [...new Set(photos)].slice(0, MOST_PHOTOS);
  return {
    reviewRating: { ratingValue: rating },
    datePublished: today,
    ...(body === '' ? {} : { reviewBody: body }),
    ...(name === '' ? {} : { author: { name } }),
    ...(image.length === 0 ? {} : { image })
  };
};

const sentWith =
  ({ publishReview, removeReview, today }: ReviewPlacePorts) =>
  (ask: Ask): Observable<Reviewing> =>
    concat(
      of(SENDING),
      (ask.kind === 'publish' ? publishReview(ask.id, reviewOf(ask.draft, today())) : removeReview(ask.id)).pipe(
        ignoreElements(),
        endWith<Reviewing>({ status: ask.kind === 'publish' ? 'published' : 'removed', id: ask.id }),
        catchError(() => of<Reviewing>({ status: 'failed', kind: ask.kind }))
      )
    );

const reviewPlace =
  (ports: ReviewPlacePorts) =>
  ({ asked }: ReviewPlaceInputs): Observable<Reviewing> =>
    asked.pipe(
      filter(isSendable),
      exhaustMap(sentWith(ports)),
      startWith(IDLE),
      shareReplay({ bufferSize: 1, refCount: true })
    );

const changedOf = (state: Reviewing): readonly string[] =>
  state.status === 'published' || state.status === 'removed' ? [state.id] : [];

const changedPlaces = (reviewing: Observable<Reviewing>): Observable<string> => reviewing.pipe(concatMap(changedOf));

export {
  type Ask,
  changedPlaces,
  type Draft,
  LONGEST_NICKNAME,
  LONGEST_TEXT,
  MOST_PHOTOS,
  type PublishReview,
  publishable,
  RATINGS,
  type RemoveReview,
  type Review,
  type Reviewing,
  reviewPlace
};
