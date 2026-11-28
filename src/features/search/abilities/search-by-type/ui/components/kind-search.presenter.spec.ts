import { describe, expect, it } from 'vitest';
import { categoryShownOf, categoryToggled } from './kind-search.presenter';

describe('category shown by a search by type', () => {
  it('is the category searched', () => {
    expect(categoryShownOf({ status: 'searching', category: 'bakeries' })).toBe('bakeries');
  });

  it('is none while closed', () => {
    expect(categoryShownOf({ status: 'closed' })).toBeUndefined();
  });
});

describe('category toggled from a chip', () => {
  it('is the category of the chip when another one is shown', () => {
    expect(categoryToggled('cafes', 'bakeries')).toBe('bakeries');
  });

  it('is the category of the chip when none is shown', () => {
    expect(categoryToggled(undefined, 'bakeries')).toBe('bakeries');
  });

  it('is none when the chip of the category shown is pressed again', () => {
    expect(categoryToggled('bakeries', 'bakeries')).toBeUndefined();
  });
});
