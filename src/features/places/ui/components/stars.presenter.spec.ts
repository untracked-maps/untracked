import { describe, expect, it } from 'vitest';
import { RATINGS, starsLabel } from './stars.presenter';

describe('the stars of a rating', () => {
  it.each([
    { rating: 1, label: '1 star out of 5' },
    { rating: 4, label: '4 stars out of 5' }
  ])('are read as $label', ({ rating, label }) => {
    expect(starsLabel(rating)).toBe(label);
  });
});

describe('the ratings a visitor may give', () => {
  it('go from 1 to 5 stars', () => {
    expect(RATINGS).toEqual([1, 2, 3, 4, 5]);
  });
});
