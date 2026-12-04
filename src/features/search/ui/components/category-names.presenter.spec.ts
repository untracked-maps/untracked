import { describe, expect, it } from 'vitest';
import { nameIn } from './category-names.presenter';

describe('name of a category', () => {
  it('tells the category in words', () => {
    expect(nameIn([])('bakeries')).toBe('Bakeries');
  });

  it('tells Mes lieux in words', () => {
    expect(nameIn([])('my-places')).toBe('My places');
  });

  it('is the name the visitor gave it', () => {
    expect(nameIn([{ category: 'cafes', name: 'Mes cafés' }])('cafes')).toBe('Mes cafés');
  });

  it('is its own name when the visitor gave it none', () => {
    expect(nameIn([{ category: 'cafes' }])('cafes')).toBe('Cafés');
  });
});
