import { from, lastValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { CategoryChoice, RowKey } from '../../../domain/categories';
import { type CategoryEdit, customiseCategories, type StoreChoice } from './customise-categories';

const storeNowhere: StoreChoice = () => of(undefined);

const choiceAfter = (
  edits: readonly CategoryEdit[],
  stored: CategoryChoice = [],
  storeChoice: StoreChoice = storeNowhere
): Promise<CategoryChoice> =>
  lastValueFrom(customiseCategories({ storedChoice: () => of(stored), storeChoice })({ edits: from(edits) }));

const rowAfter = async (edits: readonly CategoryEdit[], stored: CategoryChoice = []): Promise<readonly RowKey[]> =>
  (await choiceAfter(edits, stored)).filter(({ hidden }) => hidden !== true).map(({ category }) => category);

const hiddenAfter = async (edits: readonly CategoryEdit[]): Promise<readonly RowKey[]> =>
  (await choiceAfter(edits)).filter(({ hidden }) => hidden === true).map(({ category }) => category);

const nameAfter = async (
  edits: readonly CategoryEdit[],
  category: RowKey,
  stored: CategoryChoice = []
): Promise<string | undefined> =>
  (await choiceAfter(edits, stored)).find((customised) => customised.category === category)?.name;

const show = (category: RowKey): CategoryEdit => ({ kind: 'shown', category, shown: true });

const hide = (category: RowKey): CategoryEdit => ({ kind: 'shown', category, shown: false });

const up = (category: RowKey): CategoryEdit => ({ kind: 'moved', category, by: -1 });

const down = (category: RowKey): CategoryEdit => ({ kind: 'moved', category, by: 1 });

const name = (category: RowKey, given: string): CategoryEdit => ({ kind: 'named', category, name: given });

const DEFAULT_ROW: readonly RowKey[] = ['my-places', 'restaurants', 'cafes', 'metro', 'pharmacies'];

describe('the categories at first', () => {
  it('show the row of the former app', async () => {
    expect(await rowAfter([])).toEqual(DEFAULT_ROW);
  });

  it('list the 55 others as hidden', async () => {
    expect(await hiddenAfter([])).toHaveLength(55);
  });

  it('show the Métro', async () => {
    expect((await choiceAfter([])).some(({ category }) => category === 'metro')).toBe(true);
  });

  it('give no category a name of its own', async () => {
    expect((await choiceAfter([])).every((customised) => !('name' in customised))).toBe(true);
  });

  it('mark only hidden categories as hidden', async () => {
    expect((await choiceAfter([]))[0]).toStrictEqual({ category: 'my-places' });
  });
});

describe('a category shown or hidden', () => {
  it('joins the end of the row once shown', async () => {
    expect(await rowAfter([show('bakeries')])).toEqual([...DEFAULT_ROW, 'bakeries']);
  });

  it('leaves the hidden ones once shown', async () => {
    expect(await hiddenAfter([show('bakeries')])).not.toContain('bakeries');
  });

  it('stays in place when shown again', async () => {
    expect(await rowAfter([show('restaurants')])).toEqual(DEFAULT_ROW);
  });

  it('leaves the row once hidden', async () => {
    expect(await rowAfter([hide('cafes')])).toEqual(['my-places', 'restaurants', 'metro', 'pharmacies']);
  });

  it('leaves the row for Mes lieux once hidden', async () => {
    expect(await rowAfter([hide('my-places')])).toEqual(['restaurants', 'cafes', 'metro', 'pharmacies']);
  });

  it('goes to the top of the hidden ones once hidden', async () => {
    expect((await hiddenAfter([hide('cafes')]))[0]).toBe('cafes');
  });

  it('keeps its name once hidden', async () => {
    expect(await nameAfter([name('cafes', 'Mes cafés'), hide('cafes')], 'cafes')).toBe('Mes cafés');
  });

  it('keeps its name once shown again', async () => {
    expect(await nameAfter([name('cafes', 'Mes cafés'), hide('cafes'), show('cafes')], 'cafes')).toBe('Mes cafés');
  });
});

describe('the order of the row', () => {
  it('moves a category up', async () => {
    expect(await rowAfter([up('pharmacies')])).toEqual(['my-places', 'restaurants', 'cafes', 'pharmacies', 'metro']);
  });

  it('moves a category down', async () => {
    expect(await rowAfter([down('restaurants')])).toEqual(['my-places', 'cafes', 'restaurants', 'metro', 'pharmacies']);
  });

  it('keeps the first category first', async () => {
    expect(await rowAfter([up('my-places')])).toEqual(DEFAULT_ROW);
  });

  it('keeps the last category last', async () => {
    expect(await rowAfter([down('pharmacies')])).toEqual(DEFAULT_ROW);
  });

  it('does not move a hidden category', async () => {
    expect(await rowAfter([up('bakeries')])).toEqual(DEFAULT_ROW);
  });

  it('moves Mes lieux like the others', async () => {
    expect(await rowAfter([down('my-places')])).toEqual(['restaurants', 'my-places', 'cafes', 'metro', 'pharmacies']);
  });

  it('keeps the hidden categories after a move', async () => {
    expect(await hiddenAfter([up('pharmacies')])).toHaveLength(55);
  });
});

describe('the name of a category', () => {
  it('is the one given', async () => {
    expect(await nameAfter([name('cafes', 'Mes cafés')], 'cafes')).toBe('Mes cafés');
  });

  it('leaves the spaces around it out', async () => {
    expect(await nameAfter([name('cafes', '  Mes cafés  ')], 'cafes')).toBe('Mes cafés');
  });

  it('keeps its first 20 characters', async () => {
    expect(await nameAfter([name('cafes', 'Les cafés de mon quartier')], 'cafes')).toBe('Les cafés de mon qua');
  });

  it('ends on no space once cut', async () => {
    expect(await nameAfter([name('cafes', 'Les cafés de mon     quartier')], 'cafes')).toBe('Les cafés de mon');
  });

  it('goes back to the original once emptied', async () => {
    expect(await nameAfter([name('cafes', 'Mes cafés'), name('cafes', ' ')], 'cafes')).toBeUndefined();
  });

  it('leaves the other categories unnamed', async () => {
    expect(await nameAfter([name('cafes', 'Mes cafés')], 'restaurants')).toBeUndefined();
  });

  it('keeps a named category in the row', async () => {
    expect(await rowAfter([name('cafes', 'Mes cafés')])).toEqual(DEFAULT_ROW);
  });

  it('keeps a named hidden category hidden', async () => {
    expect(await hiddenAfter([name('bakeries', 'Pain')])).toContain('bakeries');
  });
});
