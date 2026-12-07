import { describe, expect, it } from 'vitest';
import { type DurationWords, durationIn } from './duration.presenter';

const WORDS: DurationWords = {
  minutes: (minutes) => `${minutes} min`,
  hours: (hours, minutes) => `${hours} h ${minutes}`
};

describe('a duration', () => {
  it('is told in minutes under an hour', () => {
    expect(durationIn(59, WORDS)).toBe('59 min');
  });

  it('is told in hours from an hour', () => {
    expect(durationIn(60, WORDS)).toBe('1 h 00');
  });

  it('pads the minutes after the hours', () => {
    expect(durationIn(65, WORDS)).toBe('1 h 05');
  });

  it('keeps two digits of minutes after the hours', () => {
    expect(durationIn(134, WORDS)).toBe('2 h 14');
  });
});
