import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { CategoryChoice } from '../../../../domain/categories';
import { localCategoryChoice } from './local-category-choice';

const KEY = 'untracked-maps.categories';

type FakeStorage = Pick<Storage, 'getItem' | 'setItem'> & { readonly values: Map<string, string> };

const storageOver = (values: Map<string, string>): FakeStorage => ({
  values,
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value): void => {
    values.set(key, value);
  }
});

const fakeStorage = (entries: Readonly<Record<string, string>> = {}): FakeStorage =>
  storageOver(new Map(Object.entries(entries)));

const storedWith = (value: unknown): FakeStorage => fakeStorage({ [KEY]: JSON.stringify(value) });

const readFrom = (storage: FakeStorage): Promise<CategoryChoice> => firstValueFrom(localCategoryChoice(storage).storedChoice());

const CHOICE: CategoryChoice = [
  { category: 'cafes', name: 'Mes cafés' },
  { category: 'bakeries', hidden: true }
];

const fullStorage: Pick<Storage, 'getItem' | 'setItem'> = {
  getItem: () => null,
  setItem: () => {
    throw new DOMException('The storage is full.', 'QuotaExceededError');
  }
};

describe('the local choice of categories', () => {
  it('is none on a first visit', async () => {
    expect(await readFrom(fakeStorage())).toEqual([]);
  });

  it('reads the choice kept by an earlier visit', async () => {
    expect(await readFrom(storedWith(CHOICE))).toEqual(CHOICE);
  });

  it('reads the device when asked, not before', async () => {
    const storage = fakeStorage();
    const choice$ = localCategoryChoice(storage).storedChoice();
    storage.setItem(KEY, JSON.stringify(CHOICE));

    expect(await firstValueFrom(choice$)).toEqual(CHOICE);
  });

  it('keeps the choice under its own key', async () => {
    const storage = fakeStorage();
    await firstValueFrom(localCategoryChoice(storage).storeChoice(CHOICE));

    expect(storage.values.get(KEY)).toBe(JSON.stringify(CHOICE));
  });

  it('keeps the choice only once asked', () => {
    const storage = fakeStorage();
    localCategoryChoice(storage).storeChoice(CHOICE);

    expect(storage.values.size).toBe(0);
  });

  it('lets the choice stand for the visit when the storage is full', async () => {
    expect(await firstValueFrom(localCategoryChoice(fullStorage).storeChoice(CHOICE))).toBeUndefined();
  });
});

describe('the local choice of categories kept by another version', () => {
  it('is none when what is kept is not JSON', async () => {
    expect(await readFrom(fakeStorage({ [KEY]: '[{' }))).toEqual([]);
  });

  it('is none when what is kept is not a list', async () => {
    expect(await readFrom(storedWith({ category: 'cafes' }))).toEqual([]);
  });

  it('skips what is not an object', async () => {
    expect(await readFrom(storedWith(['cafes', null, { category: 'bars' }]))).toEqual([{ category: 'bars' }]);
  });

  it('reads Mes lieux back', async () => {
    expect(await readFrom(storedWith([{ category: 'my-places' }]))).toEqual([{ category: 'my-places' }]);
  });

  it('skips a category this version does not know', async () => {
    expect(await readFrom(storedWith([{ category: 'drive-in' }, { category: 'bars' }]))).toEqual([{ category: 'bars' }]);
  });

  it('skips a name that is not text', async () => {
    expect(await readFrom(storedWith([{ category: 'bars', name: 12 }]))).toEqual([{ category: 'bars' }]);
  });

  it('reads as shown a category whose hiding is not true', async () => {
    expect(await readFrom(storedWith([{ category: 'bars', hidden: 'yes' }]))).toEqual([{ category: 'bars' }]);
  });

  it('skips the fields it does not know', async () => {
    expect(await readFrom(storedWith([{ category: 'bars', colour: 'red' }]))).toEqual([{ category: 'bars' }]);
  });
});
