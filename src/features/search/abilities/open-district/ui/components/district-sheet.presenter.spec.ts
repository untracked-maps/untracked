import { describe, expect, it } from 'vitest';
import type { District } from '../../domain/open-district';
import { districtShownOf } from './district-sheet.presenter';

const MARAIS: District = {
  name: 'Le Marais',
  postalCode: '75004',
  addressLocality: 'Paris',
  coordinates: { longitude: 2.36, latitude: 48.86 }
};

describe('district shown by its sheet', () => {
  it('is the district opened', () => {
    expect(districtShownOf({ status: 'open', district: MARAIS, outline: [] })).toBe(MARAIS);
  });

  it('is none while the sheet is closed', () => {
    expect(districtShownOf({ status: 'closed' })).toBeUndefined();
  });
});
