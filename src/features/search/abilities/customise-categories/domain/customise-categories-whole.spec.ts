import { from, lastValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type CategoryChoice, isShown, type RowKey, rowOf } from '../../../domain/categories';
import { type CategoryEdit, customiseCategories, type StoreChoice } from './customise-categories';

const keepNothing: StoreChoice = () => of(undefined);

const choiceWith = (
  edits: readonly CategoryEdit[],
  stored: CategoryChoice = [],
  storeChoice: StoreChoice = keepNothing
): Promise<CategoryChoice> =>
  lastValueFrom(customiseCategories({ storedChoice: () => of(stored), storeChoice })({ edits: from(edits) }));

const keysOf = (choice: CategoryChoice): readonly RowKey[] => choice.map(({ category }) => category);

const rowWith = async (edits: readonly CategoryEdit[], stored?: CategoryChoice): Promise<readonly RowKey[]> =>
  keysOf(rowOf(await choiceWith(edits, stored)));

const hiddenWith = async (edits: readonly CategoryEdit[]): Promise<readonly RowKey[]> =>
  keysOf((await choiceWith(edits)).filter((customised) => !isShown(customised)));

const nameWith = async (
  edits: readonly CategoryEdit[],
  category: RowKey,
  stored?: CategoryChoice
): Promise<string | undefined> =>
  (await choiceWith(edits, stored)).find((customised) => customised.category === category)?.name;

const UNDONE: CategoryEdit = { kind: 'undone' };

const RESET: CategoryEdit = { kind: 'reset' };

const ORIGINAL_ROW: readonly RowKey[] = ['my-places', 'restaurants', 'cafes', 'metro', 'pharmacies'];

describe('a whole group', () => {
  it('joins the end of the row once shown', async () => {
    expect(await rowWith([{ kind: 'group', group: 'health-and-animals', shown: true }])).toEqual([
      ...ORIGINAL_ROW,
      'doctors',
      'hospitals',
      'vets',
      'pet-shops'
    ]);
  });

  it('leaves the row once hidden', async () => {
    expect(await rowWith([{ kind: 'group', group: 'food-and-drink', shown: false }])).toEqual([
      'my-places',
      'metro',
      'pharmacies'
    ]);
  });

  it('leaves Mes lieux in the row once hidden', async () => {
    expect(await rowWith([{ kind: 'group', group: 'getting-around', shown: false }])).toEqual([
      'my-places',
      'restaurants',
      'cafes',
      'pharmacies'
    ]);
  });

  it('goes to the top of the hidden ones once hidden', async () => {
    expect((await hiddenWith([{ kind: 'group', group: 'food-and-drink', shown: false }])).slice(0, 3)).toEqual([
      'restaurants',
      'cafes',
      'bars'
    ]);
  });

  it('is taken back as a whole', async () => {
    expect(
      await rowWith([
        { kind: 'moved', category: 'pharmacies', by: -1 },
        { kind: 'group', group: 'food-and-drink', shown: false },
        UNDONE
      ])
    ).toEqual(['my-places', 'restaurants', 'cafes', 'pharmacies', 'metro']);
  });

  it('is taken back once only', async () => {
    expect(await rowWith([{ kind: 'group', group: 'health-and-animals', shown: true }, UNDONE, UNDONE])).toEqual(ORIGINAL_ROW);
  });

  it('is no longer taken back once another change follows', async () => {
    expect(
      await rowWith([
        { kind: 'group', group: 'health-and-animals', shown: true },
        { kind: 'shown', category: 'doctors', shown: false },
        UNDONE
      ])
    ).toEqual([...ORIGINAL_ROW, 'hospitals', 'vets', 'pet-shops']);
  });
});

describe('a whole group, among the other categories', () => {
  it('keeps every category once shown', async () => {
    expect(await choiceWith([{ kind: 'group', group: 'health-and-animals', shown: true }])).toHaveLength(60);
  });

  it('leaves its hidden categories where they were once hidden', async () => {
    expect(
      (
        await hiddenWith([
          { kind: 'shown', category: 'pharmacies', shown: false },
          { kind: 'group', group: 'food-and-drink', shown: false }
        ])
      ).slice(0, 3)
    ).toEqual(['restaurants', 'cafes', 'pharmacies']);
  });
});

describe('the original categories', () => {
  it('come back when asked', async () => {
    expect(
      await rowWith([
        { kind: 'shown', category: 'bakeries', shown: true },
        { kind: 'shown', category: 'cafes', shown: false },
        RESET
      ])
    ).toEqual(ORIGINAL_ROW);
  });

  it('erase the names given', async () => {
    expect(await nameWith([{ kind: 'named', category: 'cafes', name: 'Mes cafés' }, RESET], 'cafes')).toBeUndefined();
  });

  it('can be taken back', async () => {
    expect(await nameWith([{ kind: 'named', category: 'cafes', name: 'Mes cafés' }, RESET, UNDONE], 'cafes')).toBe('Mes cafés');
  });

  it('leave nothing to take back at first', async () => {
    expect(await rowWith([UNDONE])).toEqual(ORIGINAL_ROW);
  });
});
