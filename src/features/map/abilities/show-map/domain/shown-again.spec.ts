import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Coordinates } from './show-map';
import { shownAgain } from './shown-again';

const LOUVRE: Coordinates = { longitude: 2.337_64, latitude: 48.860_61 };

const ORSAY: Coordinates = { longitude: 2.326_56, latitude: 48.86 };

const expectShownAgain = (shown: string, covered: string, expected: string): void =>
  new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ hot, expectObservable }) => {
    expectObservable(
      shownAgain({
        shown: hot(shown, { l: LOUVRE, o: ORSAY, n: undefined }),
        covered: hot(covered, { t: true, f: false })
      })
    ).toBe(expected, { l: LOUVRE, o: ORSAY });
  });

describe('the place shown again', () => {
  it('is the one of the sheet once nothing covers it any more', () => {
    expectShownAgain('l', 'ftf', '--l');
  });

  it('is the last one the sheet was opened on', () => {
    expectShownAgain('lo', 'ftf', '--o');
  });

  it('is none while the sheet was never covered', () => {
    expectShownAgain('l', 'ff', '');
  });

  it('is none while the sheet is still covered', () => {
    expectShownAgain('l', 'ftt', '');
  });

  it('is none without a sheet', () => {
    expectShownAgain('n', 'ftf', '');
  });

  it('is none for a sheet opened later', () => {
    expectShownAgain('n--l', 'ftf', '');
  });
});
