import { describe, expect, it } from 'vitest';
import { distanceText } from './distance-text';

const NARROW_SPACE = String.fromCodePoint(0x20_2f);

describe('a distance in metres', () => {
  it('is never shorter than 10 m', () => {
    expect(distanceText(0, 'en')).toBe('10 m');
  });

  it('is rounded to 10 m', () => {
    expect(distanceText(46, 'en')).toBe('50 m');
  });

  it('goes up to just under 950 m', () => {
    expect(distanceText(944, 'en')).toBe('940 m');
  });
});

describe('a distance in kilometres', () => {
  it('has a tenth from 950 m', () => {
    expect(distanceText(950, 'en')).toBe('1.0 km');
  });

  it('has a tenth just under 9.5 km', () => {
    expect(distanceText(9499, 'en')).toBe('9.5 km');
  });

  it('is whole from 9.5 km', () => {
    expect(distanceText(9500, 'en')).toBe('10 km');
  });

  it('is written in the language of the page', () => {
    expect(distanceText(1240, 'fr')).toBe(`1,2${NARROW_SPACE}km`);
  });
});
