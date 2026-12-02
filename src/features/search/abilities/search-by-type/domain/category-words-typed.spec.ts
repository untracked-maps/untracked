import { describe, expect, it } from 'vitest';
import { categoryNamedIn } from './category-words';

describe('a moment typed with a category', () => {
  it.each([
    ['café 21h', 1260],
    ['café 21h30', 1290],
    ['café 21 h', 1260],
    ['café 21 h 30', 1290],
    ['café 21:30', 1290],
    ['café à 9h', 540],
    ['café vers 0h05', 5]
  ])('reads the hour of "%s"', (query, minutes) => {
    expect(categoryNamedIn(query, [])?.moment).toEqual({ minutes });
  });

  it.each(['café 24h', 'café 21h60', 'café 21 h 60', 'café 21 60', 'café 21', 'café 123h'])(
    'reads no hour in "%s"',
    (query) => {
      expect(categoryNamedIn(query, [])).toBeUndefined();
    }
  );

  it.each([
    ['café aujourd’hui', { ahead: 0 }],
    ['café demain', { ahead: 1 }],
    ['café après-demain', { ahead: 2 }],
    ['café lundi', { weekday: 1 }],
    ['café midi', { minutes: 750 }],
    ['café après-midi', { minutes: 900 }],
    ['café ce soir', { minutes: 1200, evening: true }],
    ['café ouvert', { now: true }],
    ['café ouvert demain 9h', { now: true, ahead: 1, minutes: 540 }]
  ])('reads "%s"', (query, moment) => {
    expect(categoryNamedIn(query, [])?.moment).toEqual(moment);
  });

  it('leaves a word of the category it names', () => {
    expect(categoryNamedIn('boîte de nuit', [])).toEqual({ category: 'nightclubs' });
  });

  it('takes a word of another category as a moment', () => {
    expect(categoryNamedIn('pharmacie de nuit', [])).toEqual({ category: 'pharmacies', moment: { minutes: 1380 } });
  });

  it('keeps a leading word that leads to nothing', () => {
    expect(categoryNamedIn('café avec', [])).toBeUndefined();
  });
});

describe('criteria typed with a category', () => {
  it('are the filters they name', () => {
    expect(categoryNamedIn('café avec terrasse à emporter', [])?.criteria).toEqual(['terrace', 'takeaway']);
  });

  it('are told once each', () => {
    expect(categoryNamedIn('restaurant accessible en fauteuil', [])?.criteria).toEqual(['wheelchair']);
  });

  it('are none when none is typed', () => {
    expect(categoryNamedIn('café', [])).toEqual({ category: 'cafes' });
  });
});

describe('a dish typed', () => {
  it('names the restaurants alone', () => {
    expect(categoryNamedIn('italienne', [])).toEqual({ category: 'restaurants', dish: 'italian' });
  });

  it('names the restaurants with their words', () => {
    expect(categoryNamedIn('restaurant vegan', [])).toEqual({ category: 'restaurants', dish: 'vegan' });
  });

  it('names nothing with another category', () => {
    expect(categoryNamedIn('bar italien', [])).toBeUndefined();
  });

  it('names nothing with a word of no category', () => {
    expect(categoryNamedIn('italien garcia', [])).toBeUndefined();
  });
});
