import { from, lastValueFrom, type Observable, of, Subject, throwError, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import {
  type Ask,
  changedPlaces,
  type Draft,
  publishable,
  RATINGS,
  type Review,
  type Reviewing,
  reviewPlace
} from './review-place';

const DRAFT: Draft = { rating: 4, text: '', author: '', photos: [] };

type Served = {
  readonly kept: Review[];
  readonly removed: string[];
};

const serving = (answer: Observable<unknown> = of(undefined)): Served & Parameters<typeof reviewPlace>[0] => {
  const kept: Review[] = [];
  const removed: string[] = [];
  return {
    kept,
    removed,
    publishReview: (_id: string, review: Review): Observable<unknown> => {
      kept.push(review);
      return answer;
    },
    removeReview: (id: string): Observable<unknown> => {
      removed.push(id);
      return answer;
    },
    today: (): string => '2026-12-17'
  };
};

const publishing = (draft: Partial<Draft> = {}): Ask => ({ kind: 'publish', id: 'cafe', draft: { ...DRAFT, ...draft } });

const keptOf = async (draft: Partial<Draft>): Promise<Review | undefined> => {
  const served = serving();
  await lastValueFrom(reviewPlace(served)({ asked: of(publishing(draft)) }));
  return served.kept[0];
};

const statesOf = (served: ReturnType<typeof serving>, ...asks: readonly Ask[]): Promise<readonly Reviewing[]> =>
  lastValueFrom(reviewPlace(served)({ asked: of(...asks) }).pipe(toArray()));

describe('the ratings offered', () => {
  it('go from one star to five', () => {
    expect(RATINGS).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('a publishable review', () => {
  it.each([
    { rating: 1, publishable: true },
    { rating: 5, publishable: true },
    { rating: 0, publishable: false },
    { rating: 6, publishable: false },
    { rating: 4.5, publishable: false }
  ])('is rated $rating: publishable $publishable', ({ rating, publishable: expected }) => {
    expect(publishable({ rating })).toBe(expected);
  });
});

describe('a published review', () => {
  it('holds only its rating and its day when the visitor wrote nothing', async () => {
    expect(await keptOf({})).toStrictEqual({ reviewRating: { ratingValue: 4 }, datePublished: '2026-12-17' });
  });
  it('holds its text, its nickname and its photos', async () => {
    expect(await keptOf({ text: 'Bon.', author: 'Merle du parc', photos: ['data:image/jpeg;base64,/9j/'] })).toStrictEqual({
      reviewRating: { ratingValue: 4 },
      datePublished: '2026-12-17',
      reviewBody: 'Bon.',
      author: { name: 'Merle du parc' },
      image: ['data:image/jpeg;base64,/9j/']
    });
  });
  it('ends with no space once cut', async () => {
    expect((await keptOf({ text: `${'a'.repeat(999)} b` }))?.reviewBody).toBe('a'.repeat(999));
  });
  it('cuts its text once trimmed', async () => {
    expect((await keptOf({ text: `  ${'a'.repeat(1000)}` }))?.reviewBody).toBe('a'.repeat(1000));
  });
  it('holds four photos at most', async () => {
    expect((await keptOf({ photos: ['1', '2', '3', '4', '5'] }))?.image).toEqual(['1', '2', '3', '4']);
  });
  it('holds a photo added twice once, and still four photos', async () => {
    expect((await keptOf({ photos: ['1', '1', '2', '3', '4'] }))?.image).toEqual(['1', '2', '3', '4']);
  });
  it('keeps a nickname of 40 characters whole', async () => {
    expect((await keptOf({ author: 'c'.repeat(40) }))?.author?.name).toBe('c'.repeat(40));
  });
  it('is not sent without a rating', async () => {
    expect(await keptOf({ rating: 0 })).toBeUndefined();
  });
});

describe('the sending of a review', () => {
  it('is told while it lasts, then once done', async () => {
    expect(await statesOf(serving(), publishing())).toEqual([
      { status: 'idle' },
      { status: 'sending' },
      { status: 'published', id: 'cafe' }
    ]);
  });
  it('tells a removal once done', async () => {
    expect((await statesOf(serving(), { kind: 'remove', id: 'cafe' })).at(-1)).toEqual({ status: 'removed', id: 'cafe' });
  });
  it('tells a failed removal', async () => {
    expect((await statesOf(serving(throwError(() => new Error('full'))), { kind: 'remove', id: 'cafe' })).at(-1)).toEqual({
      status: 'failed',
      kind: 'remove'
    });
  });
  it('waits for the service to finish', async () => {
    expect((await statesOf(serving(of(1, 2)), publishing())).map(({ status }) => status)).toEqual([
      'idle',
      'sending',
      'published'
    ]);
  });
  it('removes the review of the place asked', async () => {
    const served = serving();
    await statesOf(served, { kind: 'remove', id: 'bar' });
    expect(served.removed).toEqual(['bar']);
  });
  it('may be tried again once it failed', () => {
    const answers = new Subject<unknown>();
    const served = serving(answers);
    const asked = new Subject<Ask>();
    reviewPlace(served)({ asked }).subscribe();
    asked.next(publishing());
    answers.error(new Error('full'));
    asked.next(publishing());
    expect(served.kept).toHaveLength(2);
  });
  it('lets go of the asks once nobody looks', () => {
    const asked = new Subject<Ask>();
    reviewPlace(serving())({ asked }).subscribe().unsubscribe();
    expect(asked.observed).toBe(false);
  });
});

const STATES: readonly Reviewing[] = [
  { status: 'idle' },
  { status: 'sending' },
  { status: 'published', id: 'cafe' },
  { status: 'failed', kind: 'publish' },
  { status: 'removed', id: 'bar' }
];

describe('the places whose reviews changed', () => {
  it('are those published or removed', async () => {
    expect(await lastValueFrom(changedPlaces(from(STATES)).pipe(toArray()))).toEqual(['cafe', 'bar']);
  });
});
