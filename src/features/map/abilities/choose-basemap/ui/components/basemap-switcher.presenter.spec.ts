import { describe, expect, it } from 'vitest';
import { basemapOptions, creditsSatellite } from './basemap-switcher.presenter';

describe('the options of the basemap switcher', () => {
  it('name each basemap, in the order of the choices', () => {
    expect(basemapOptions().map(({ value, label }) => `${value} ${label}`)).toEqual(['plan Plan', 'satellite Satellite']);
  });
});

describe('the credit of the satellite imagery', () => {
  it('is shown on the satellite basemap', () => {
    expect(creditsSatellite('satellite')).toBe(true);
  });

  it('is hidden on the plan', () => {
    expect(creditsSatellite('plan')).toBe(false);
  });
});
