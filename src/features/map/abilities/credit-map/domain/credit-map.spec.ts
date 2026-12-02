import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { creditMap } from './credit-map';

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

describe('credit map', () => {
  it('shows the credit as soon as the map opens', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(creditMap({ moves: hot('---') })).toBe('s', { s: false });
    });
  });

  it('folds the credit away once the visitor moves the map', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(creditMap({ moves: hot('--m', { m: undefined }) })).toBe('s-(f|)', { s: false, f: true });
    });
  });

  it('keeps the credit folded away when the visitor moves the map again', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(creditMap({ moves: hot('--mm', { m: undefined }) })).toBe('s-(f|)', { s: false, f: true });
    });
  });
});
