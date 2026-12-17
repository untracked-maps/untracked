import { describe, expect, it } from 'vitest';
import { photosIn, ratedIn } from './reviews-in';

describe('the rating of a place', () => {
  it('is its average and its count once reviewed', () => {
    expect(ratedIn({ status: 'rated', id: 'cafe', average: 4.25, count: 4, ranks: true, reviews: [] })).toEqual({
      average: 4.25,
      count: 4
    });
  });
  it('is none without reviews', () => {
    expect(ratedIn({ status: 'none' })).toBeUndefined();
  });
});

describe('the photos of the reviews of a place', () => {
  it('are those of every review, in their order', () => {
    expect(
      photosIn({
        status: 'rated',
        id: 'cafe',
        average: 4,
        count: 3,
        ranks: true,
        reviews: [
          { rating: 5, published: '2026-11-02', photos: ['photos/cafe-05.svg', 'photos/cafe-06.svg'] },
          { rating: 4, published: '2026-10-02', photos: [] },
          { rating: 3, published: '2026-09-02', photos: ['photos/cafe-01.svg'] }
        ]
      })
    ).toEqual(['photos/cafe-05.svg', 'photos/cafe-06.svg', 'photos/cafe-01.svg']);
  });
  it('are none without reviews', () => {
    expect(photosIn({ status: 'none' })).toEqual([]);
  });
});
