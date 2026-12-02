import { describe, expect, it } from 'vitest';
import { isAsked } from './asked.presenter';

describe('a category asked with more', () => {
  it('is asked with a moment', () => {
    expect(isAsked({ category: 'cafes', when: { kind: 'now' } })).toBe(true);
  });

  it('is asked with criteria', () => {
    expect(isAsked({ category: 'cafes', active: [] })).toBe(true);
  });

  it('is asked with a dish', () => {
    expect(isAsked({ category: 'restaurants', dish: 'thai' })).toBe(true);
  });

  it('is not asked with the category alone', () => {
    expect(isAsked({ category: 'cafes' })).toBe(false);
  });
});
