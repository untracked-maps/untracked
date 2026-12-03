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
    expect(categoryNamedIn(query, [])?.when).toEqual({ kind: 'at', daysAhead: 0, minutes });
  });

  it.each([
    'café 24h',
    'café 21h60',
    'café 21 h 60',
    'café 21 60',
    'café 21',
    'café 123h',
    'café 21h30x',
    'café 1e1 h',
    'café 21 0e10',
    'café 21 10e0'
  ])('reads no hour in "%s"', (query) => {
    expect(categoryNamedIn(query, [])).toBeUndefined();
  });

  it.each([
    ['café aujourd’hui', { kind: 'day', daysAhead: 0 }],
    ['café demain', { kind: 'day', daysAhead: 1 }],
    ['café après-demain', { kind: 'day', daysAhead: 2 }],
    ['café mardi', { kind: 'day', daysAhead: 2 }],
    ['café midi', { kind: 'at', daysAhead: 0, minutes: 750 }],
    ['café après-midi', { kind: 'at', daysAhead: 0, minutes: 900 }],
    ['café ce soir', { kind: 'at', daysAhead: 0, minutes: 1200 }],
    ['café ouvert', { kind: 'now' }],
    ['café ouvert demain 9h', { kind: 'at', daysAhead: 1, minutes: 540 }]
  ])('reads "%s" on a Sunday at midnight', (query, when) => {
    expect(categoryNamedIn(query, [])?.when).toEqual(when);
  });

  it('reads the evening as now once it has begun', () => {
    expect(categoryNamedIn('bar ce soir', [], { weekday: 3, minutes: 1380 })?.when).toEqual({ kind: 'now' });
  });

  it('reads a moment from the clock told', () => {
    expect(categoryNamedIn('café 13h', [], { weekday: 3, minutes: 900 })?.when).toEqual({ kind: 'now' });
  });

  it('leaves a word of the category it names', () => {
    expect(categoryNamedIn('boîte de nuit', [])).toEqual({ category: 'nightclubs' });
  });

  it('takes a word of another category as a moment', () => {
    expect(categoryNamedIn('pharmacie de nuit', [])).toEqual({
      category: 'pharmacies',
      when: { kind: 'at', daysAhead: 0, minutes: 1380 }
    });
  });

  it('keeps a leading word that leads to nothing', () => {
    expect(categoryNamedIn('café avec', [])).toBeUndefined();
  });
});

describe('criteria typed with a category', () => {
  it('are the filters they name', () => {
    expect(categoryNamedIn('café avec terrasse à emporter', [])?.criteria).toEqual(['terrace', 'takeaway']);
  });

  it('include the vegetarian dishes', () => {
    expect(categoryNamedIn('restaurant végétarien', [])?.criteria).toEqual(['vegetarian']);
  });

  it('follow a moment of two words', () => {
    expect(categoryNamedIn('café après-midi avec terrasse', [])?.criteria).toEqual(['terrace']);
  });

  it('are told once each', () => {
    expect(categoryNamedIn('restaurant accessible en fauteuil', [])?.criteria).toEqual(['wheelchair']);
  });

  it('are none when none is typed', () => {
    expect(categoryNamedIn('café', [])).toStrictEqual({ category: 'cafes' });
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
