import { describe, expect, it } from 'vitest';
import type { CategoryChoice } from '../../../../domain/categories';
import { receivedCategoriesText } from './received-categories.presenter';

const CHOICE: CategoryChoice = [
  { category: 'cafes' },
  { category: 'bakeries', hidden: true },
  { category: 'parks', hidden: true }
];

describe('the categories a transfer brings', () => {
  it('are counted when the bar lacks them', () => {
    expect(receivedCategoriesText(CHOICE, [{ category: 'bakeries' }, { category: 'parks' }])).toBe(
      '2 categories to add to the bar'
    );
  });

  it('are told in the singular when there is one, without those of the bar', () => {
    expect(receivedCategoriesText(CHOICE, [{ category: 'cafes' }, { category: 'parks' }])).toBe('1 category to add to the bar');
  });

  it('are not told when the bar has them all', () => {
    expect(receivedCategoriesText(CHOICE, [{ category: 'cafes' }])).toBeUndefined();
  });
});
