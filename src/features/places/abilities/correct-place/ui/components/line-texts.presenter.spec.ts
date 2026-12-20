import { describe, expect, it } from 'vitest';
import { answersOf, lineTexts, wordOf } from './line-texts.presenter';

describe('the texts of the lines', () => {
  it('name the phone', () => {
    expect(lineTexts().labels.phone).toBe('Phone');
  });

  it('type the website as an address', () => {
    expect(lineTexts().inputModes.website).toBe('url');
  });

  it('type the phone as a number', () => {
    expect(lineTexts().inputModes.phone).toBe('tel');
  });

  it('refuse an empty value', () => {
    expect(lineTexts().refusals.empty).toBe('Give a value, or touch “Cancel”.');
  });

  it('answer with words', () => {
    expect(wordOf(lineTexts().words, 'limited')).toBe('Partial');
  });
});

describe('the answers of a line', () => {
  it('are yes or no for the terrace', () => {
    expect(answersOf('terrace')).toStrictEqual(['yes', 'no']);
  });

  it('are yes, limited or no for the wheelchair access', () => {
    expect(answersOf('wheelchair')).toStrictEqual(['yes', 'limited', 'no']);
  });
});
