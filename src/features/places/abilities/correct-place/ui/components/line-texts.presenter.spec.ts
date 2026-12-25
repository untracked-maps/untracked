import { describe, expect, it } from 'vitest';
import { ADD_HOURS, answersOf, lineTexts, wordOf } from './line-texts.presenter';

describe('the texts of the lines', () => {
  it('name the opening hours', () => {
    expect(lineTexts().labels.openingHours).toBe('Opening hours');
  });

  it('type the website as an address', () => {
    expect(lineTexts().inputModes.website).toBe('url');
  });

  it('type the phone as a number', () => {
    expect(lineTexts().inputModes.phone).toBe('tel');
  });

  it('refuse overlapping ranges', () => {
    expect(lineTexts().refusals.overlap).toBe('Two ranges of the same day overlap.');
  });

  it('refuse a night that runs into the next day', () => {
    expect(lineTexts().refusals['overlap of days']).toBe('The hours of two days in a row overlap.');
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

describe('the command that adds opening hours', () => {
  it('is a custom command', () => {
    expect(ADD_HOURS).toBe('--add-hours');
  });
});
