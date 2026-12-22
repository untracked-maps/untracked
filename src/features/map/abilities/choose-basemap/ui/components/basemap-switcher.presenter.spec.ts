import { describe, expect, it } from 'vitest';
import { basemapOptions } from './basemap-switcher.presenter';

describe('the options of the basemap switcher', () => {
  it('name each basemap, in the order of the choices', () => {
    expect(basemapOptions().map(({ value, label }) => `${value} ${label}`)).toEqual([
      'plan Plan',
      'transit Transit',
      'satellite Satellite',
      'bike Cycling'
    ]);
  });
});
