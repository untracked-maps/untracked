import { from, lastValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type CategoryChoice, isShown, rowOf } from '../../../domain/categories';
import { addedCategories, type SentCategory } from './category-transfers';
import { type CategoryEdit, customiseCategories } from './customise-categories';

const choiceAfter = (edits: readonly CategoryEdit[]): Promise<CategoryChoice> =>
  lastValueFrom(customiseCategories({ storedChoice: () => of([]), storeChoice: () => of(undefined) })({ edits: from(edits) }));

const afterReceiving = (...categories: readonly SentCategory[]): Promise<CategoryChoice> =>
  choiceAfter([
    { kind: 'named', category: 'parks', name: 'Verdure' },
    { kind: 'received', categories }
  ]);

const ORIGINAL_ROW: CategoryChoice = [
  { category: 'my-places' },
  { category: 'restaurants' },
  { category: 'cafes' },
  { category: 'metro' },
  { category: 'pharmacies' }
];

describe('the categories sent with the places', () => {
  it('are those added to the original row, with the name given', async () => {
    const choice = await choiceAfter([
      { kind: 'shown', category: 'bakeries', shown: true },
      { kind: 'named', category: 'bakeries', name: 'Du pain' },
      { kind: 'named', category: 'cafes', name: 'Mes cafés' },
      { kind: 'named', category: 'parks', name: 'Verdure' }
    ]);
    expect(addedCategories(choice)).toStrictEqual([{ category: 'bakeries', name: 'Du pain' }]);
  });
});

describe('the categories received with places', () => {
  it('join the end of the row in the order sent, each once, with the name sent', async () => {
    const choice = await afterReceiving(
      { category: 'toilets', name: 'Pipi' },
      { category: 'bakeries' },
      { category: 'toilets', name: 'WC' }
    );
    expect(rowOf(choice)).toStrictEqual([...ORIGINAL_ROW, { category: 'toilets', name: 'Pipi' }, { category: 'bakeries' }]);
  });

  it('keep the name given on this device', async () => {
    expect(rowOf(await afterReceiving({ category: 'parks', name: 'Parcs' }))).toStrictEqual([
      ...ORIGINAL_ROW,
      { category: 'parks', name: 'Verdure' }
    ]);
  });

  it('leave the row as it is when it has them already or does not know them', async () => {
    expect(
      rowOf(await afterReceiving({ category: 'cafes', name: 'Bistrots' }, { category: 'cinemas-drive-in' }))
    ).toStrictEqual(ORIGINAL_ROW);
  });

  it('leave the other categories hidden, in their order', async () => {
    const hidden = (choice: CategoryChoice): CategoryChoice => choice.filter((customised) => !isShown(customised));
    const before = await choiceAfter([]);
    expect(hidden(await choiceAfter([{ kind: 'received', categories: [{ category: 'bakeries' }] }]))).toStrictEqual(
      hidden(before).filter(({ category }) => category !== 'bakeries')
    );
  });
});
