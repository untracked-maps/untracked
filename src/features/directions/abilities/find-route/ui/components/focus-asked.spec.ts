import { of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type FocusAsked, focusedOn } from './focus-asked';

const focusesAfter = (own: FocusAsked, asked: readonly FocusAsked[], left = false): number => {
  const asks = new Subject<FocusAsked>();
  const focuses: string[] = [];
  const leave = focusedOn(
    asks,
    own
  )({
    focus: () => {
      focuses.push(own);
    }
  });
  if (left) {
    leave();
  }
  asked.map((each) => asks.next(each));
  return focuses.length;
};

describe('the focus asked of a button of the directions', () => {
  it('is taken by the button it names', () => {
    expect(focusesAfter('go', ['go'])).toBe(1);
  });

  it('leaves the sheet where it is', () => {
    const options: unknown[] = [];
    focusedOn(
      of('go'),
      'go'
    )({
      focus: (given) => {
        options.push(given);
      }
    });

    expect(options).toEqual([{ preventScroll: true }]);
  });

  it('is left to another button', () => {
    expect(focusesAfter('go', ['back', 'to'])).toBe(0);
  });

  it('is no longer taken once the button is gone', () => {
    expect(focusesAfter('go', ['go'], true)).toBe(0);
  });
});
