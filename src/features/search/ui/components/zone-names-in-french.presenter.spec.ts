import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import type { Zone } from '../../domain/zone';
import { zoneNameOf } from './zone-names.presenter';

const LOCALE = getLocale;

const FIRST: Zone = {
  name: 'Paris 1er Arrondissement',
  postcode: '75001',
  center: { longitude: 2.336, latitude: 48.862 },
  bounds: { west: 2.32, south: 48.85, east: 2.35, north: 48.87 }
};

describe('name of a zone in French', () => {
  beforeEach(() => {
    overwriteGetLocale(() => 'fr');
  });

  afterEach(() => {
    overwriteGetLocale(LOCALE);
  });

  it('is « 1er » for the first arrondissement', () => {
    expect(zoneNameOf(FIRST)).toBe('1er arrondissement');
  });

  it('is the ordinal of another arrondissement', () => {
    expect(zoneNameOf({ ...FIRST, postcode: '75011' })).toBe('11e arrondissement');
  });
});
