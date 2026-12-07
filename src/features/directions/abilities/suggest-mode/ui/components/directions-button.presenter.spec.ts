import { describe, expect, it } from 'vitest';
import { type ButtonWords, buttonTextOf } from './directions-button.presenter';

const WORDS: ButtonWords = {
  minutes: (minutes) => `${minutes} min`,
  hours: (hours, minutes) => `${hours} h ${minutes}`,
  open: () => 'Directions',
  about: (duration) => `≈ ${duration}`,
  by: (mode) => `by ${mode}`,
  openBy: (by, duration) => `Directions ${by}, ${duration}`
};

describe('the text of the directions button', () => {
  it('says directions without the position', () => {
    expect(buttonTextOf({ kind: 'unknown' }, WORDS)).toStrictEqual({ mode: undefined, shown: 'Directions', name: undefined });
  });

  it('says directions next to the place', () => {
    expect(buttonTextOf({ kind: 'near' }, WORDS)).toStrictEqual({ mode: undefined, shown: 'Directions', name: undefined });
  });

  it('shows the time on foot', () => {
    expect(buttonTextOf({ kind: 'estimated', mode: 'walk', minutes: 13 }, WORDS)).toStrictEqual({
      mode: 'walk',
      shown: '13 min',
      name: 'Directions by walk, 13 min'
    });
  });

  it('shows the time by bike as it is', () => {
    expect(buttonTextOf({ kind: 'estimated', mode: 'bike', minutes: 16 }, WORDS).shown).toBe('16 min');
  });

  it('shows the time by transit as an estimate', () => {
    expect(buttonTextOf({ kind: 'estimated', mode: 'transit', minutes: 18 }, WORDS).name).toBe(
      'Directions by transit, ≈ 18 min'
    );
  });

  it('shows the time by car as an estimate', () => {
    expect(buttonTextOf({ kind: 'estimated', mode: 'car', minutes: 65 }, WORDS).shown).toBe('≈ 1 h 05');
  });
});
