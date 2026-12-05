import { describe, expect, it } from 'vitest';
import type { CategoryChoice } from '../../../../domain/categories';
import { foundIn, groupNoticeOf, groupsOf, shownRowsOf } from './category-editor.presenter';

const CHOICE: CategoryChoice = [
  { category: 'restaurants' },
  { category: 'cafes', name: 'Mes cafés' },
  { category: 'pharmacies' },
  { category: 'bakeries', hidden: true },
  { category: 'parks', hidden: true },
  { category: 'hospitals', hidden: true, name: 'Urgences' }
];

describe('the rows shown in the editor', () => {
  it('follow the order of the row', () => {
    expect(shownRowsOf(CHOICE).map(({ category }) => category)).toEqual(['restaurants', 'cafes', 'pharmacies']);
  });

  it('tell the name the visitor gave', () => {
    expect(shownRowsOf(CHOICE)[1]?.name).toBe('Mes cafés');
  });

  it('tell the original name otherwise', () => {
    expect(shownRowsOf(CHOICE)[0]?.name).toBe('Restaurants');
  });

  it('mark the first row', () => {
    expect(shownRowsOf(CHOICE).map(({ first }) => first)).toEqual([true, false, false]);
  });

  it('mark the last row', () => {
    expect(shownRowsOf(CHOICE).map(({ last }) => last)).toEqual([false, false, true]);
  });

  it('put Mes lieux hidden among the means of getting around', () => {
    expect(
      groupsOf([{ category: 'metro' }, { category: 'my-places', hidden: true }])
        .find(({ group }) => group === 'getting-around')
        ?.hidden.map(({ category }) => category)
    ).toEqual(['my-places']);
  });
});

describe('the groups of the editor', () => {
  it('are the eight groups of the former app, in its order', () => {
    expect(groupsOf(CHOICE).map(({ title }) => title)).toEqual([
      'Food and drink',
      'Groceries',
      'Shops',
      'Services',
      'Health and animals',
      'Culture and outings',
      'Sport and outdoors',
      'Getting around'
    ]);
  });

  it('list only their hidden categories', () => {
    expect(groupsOf(CHOICE)[0]?.hidden).toEqual([{ category: 'bakeries', name: 'Bakeries' }]);
  });

  it('name a hidden category by the name the visitor gave it', () => {
    expect(groupsOf(CHOICE)[4]?.hidden).toEqual([{ category: 'hospitals', name: 'Urgences' }]);
  });

  it('offer to show all while some are hidden', () => {
    expect(groupsOf(CHOICE)[0]?.showsAll).toBe(true);
  });

  it('offer to hide all once none is hidden', () => {
    expect(groupsOf(CHOICE)[1]?.showsAll).toBe(false);
  });
});

describe('the link of a group', () => {
  it('shows all while some are hidden', () => {
    expect(groupsOf(CHOICE)[0]?.link).toEqual({ text: 'Show all', label: 'Show all “Food and drink”' });
  });

  it('hides all once none is hidden', () => {
    expect(groupsOf(CHOICE)[1]?.link).toEqual({ text: 'Hide all', label: 'Hide all “Groceries”' });
  });
});

describe('the search of the editor', () => {
  it('is none while nothing is typed', () => {
    expect(foundIn(CHOICE, ' ')).toBeUndefined();
  });

  it('finds a hidden category anywhere in its name', () => {
    expect(foundIn(CHOICE, 'arks')).toEqual([{ category: 'parks', name: 'Parks and gardens' }]);
  });

  it('finds without accents nor capitals', () => {
    expect(foundIn(CHOICE, 'URGÈNCES')).toEqual([{ category: 'hospitals', name: 'Urgences' }]);
  });

  it('leaves the categories of the row out', () => {
    expect(foundIn(CHOICE, 'restaurants')).toEqual([]);
  });

  it('lists what it finds in the order of the categories', () => {
    expect(foundIn(CHOICE, 'a')?.map(({ category }) => category)).toEqual(['bakeries', 'parks']);
  });
});

describe('the notice of a whole group', () => {
  const AllFoodShown: CategoryChoice = [{ category: 'restaurants' }, { category: 'bakeries' }];

  it('counts the categories it adds to the bar', () => {
    expect(groupNoticeOf([{ category: 'bars', hidden: true }, ...CHOICE], 'food-and-drink', true)).toBe(
      '2 categories added to the bar'
    );
  });

  it('tells one category added to the bar', () => {
    expect(groupNoticeOf(CHOICE, 'food-and-drink', true)).toBe('1 category added to the bar');
  });

  it('counts the categories it hides', () => {
    expect(groupNoticeOf(AllFoodShown, 'food-and-drink', false)).toBe('2 categories hidden');
  });

  it('tells one category hidden', () => {
    expect(groupNoticeOf([{ category: 'pharmacies' }], 'health-and-animals', false)).toBe('1 category hidden');
  });
});
