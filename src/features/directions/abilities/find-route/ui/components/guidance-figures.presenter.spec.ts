import { describe, expect, it } from 'vitest';
import { durationFigureOf, figureOf } from './guidance-figures.presenter';

const words = {
  minutes: (minutes: number): string => `${minutes} min`,
  hours: (hours: number, minutes: string): string => `${hours} h ${minutes}`
};

describe('a figure of the bar', () => {
  it('sets its unit apart, whatever the spaces of its value', () => {
    expect(figureOf('1 234 km')).toEqual({ value: '1 234', unit: 'km' });
  });
});

describe('the duration in the bar', () => {
  it('is in minutes alone under an hour', () => {
    expect(durationFigureOf(59, words)).toEqual({ value: '59', unit: 'min' });
  });

  it('is in hours and minutes from an hour', () => {
    expect(durationFigureOf(60, words)).toEqual({ value: '1 h 00', unit: 'min' });
  });
});
