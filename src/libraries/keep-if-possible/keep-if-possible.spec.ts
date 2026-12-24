import { describe, expect, it } from 'vitest';
import { keepIfPossible } from './keep-if-possible';

describe('what the app keeps on the device if it can', () => {
  it('is kept while the storage has room', () => {
    const values = new Map<string, string>();
    const setItem = (key: string, value: string): void => {
      values.set(key, value);
    };
    const kept = keepIfPossible({ setItem }, 'theme', 'dark');

    expect([kept, values.get('theme')]).toEqual([true, 'dark']);
  });

  it('is let go when the storage is full', () => {
    const setItem = (): never => {
      throw new DOMException('The storage is full.', 'QuotaExceededError');
    };

    expect(keepIfPossible({ setItem }, 'theme', 'dark')).toBe(false);
  });
});
