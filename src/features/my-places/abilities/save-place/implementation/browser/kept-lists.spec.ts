import { describe, expect, it } from 'vitest';
import { listsKept } from './kept-lists';

const storageWith = (kept: Readonly<Record<string, string>>): Pick<Storage, 'getItem'> => ({
  getItem: (key) => kept[key] ?? null
});

describe('lists kept on this device', () => {
  it('are there once the visitor saved a place', () => {
    expect(listsKept(storageWith({ 'untracked-maps.my-places': '[]' }))).toBe(true);
  });

  it('are not there on a first visit', () => {
    expect(listsKept(storageWith({ 'untracked-maps.theme': 'dark' }))).toBe(false);
  });
});
