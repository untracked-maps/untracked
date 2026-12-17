import { describe, expect, it } from 'vitest';
import { authorName, averageLabel, averageText, countText, filledStars, monthOf, starsLabel } from './reviews.presenter';

describe('the average of a place', () => {
  it.each([
    { average: 4.25, locale: 'fr', text: '4,3' },
    { average: 4.25, locale: 'en', text: '4.3' },
    { average: 5, locale: 'fr', text: '5,0' },
    { average: 3.333_333, locale: 'en', text: '3.3' }
  ])('writes $average as $text in $locale', ({ average, locale, text }) => {
    expect(averageText(average, locale)).toBe(text);
  });
  it('is read out of 5', () => {
    expect(averageLabel(4.25, 'en')).toBe('Rating: 4.3 out of 5');
  });
});

describe('the stars of a rating', () => {
  it.each([
    { rating: 4.25, filled: [true, true, true, true, false] },
    { rating: 4.5, filled: [true, true, true, true, true] },
    { rating: 1, filled: [true, false, false, false, false] },
    { rating: 0, filled: [false, false, false, false, false] }
  ])('fill $rating to the nearest star', ({ rating, filled }) => {
    expect(filledStars(rating)).toEqual(filled);
  });
  it.each([
    { rating: 1, label: '1 star out of 5' },
    { rating: 4, label: '4 stars out of 5' }
  ])('are read as $label', ({ rating, label }) => {
    expect(starsLabel(rating)).toBe(label);
  });
});

describe('a review', () => {
  it.each([
    { count: 1, text: '1 review' },
    { count: 4, text: '4 reviews' }
  ])('counts $count as $text', ({ count, text }) => {
    expect(countText(count)).toBe(text);
  });
  it.each([
    { published: '2026-11-02', locale: 'fr', month: 'novembre 2026' },
    { published: '2026-01-01', locale: 'en', month: 'January 2026' },
    { published: '2025-12-31', locale: 'en', month: 'December 2025' }
  ])('was published in $month', ({ published, locale, month }) => {
    expect(monthOf(published, locale)).toBe(month);
  });
  it('names its author', () => {
    expect(authorName('Héron du canal')).toBe('Héron du canal');
  });
  it('is anonymous without an author', () => {
    expect(authorName(undefined)).toBe('Anonymous');
  });
});
