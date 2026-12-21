import { afterEach, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import { openStreetMapDetail } from './about.presenter';

const LOCALE = getLocale;

afterEach(() => {
  overwriteGetLocale(LOCALE);
});

describe('the line of OpenStreetMap in « About this map »', () => {
  it('dates the places with the day of their data', () => {
    expect(openStreetMapDetail('2026-12-14', 'en')).toBe('The free map, made by volunteers · places of December 14, 2026');
  });

  it('writes the first of the month as a number in English', () => {
    expect(openStreetMapDetail('2026-01-01', 'en')).toBe('The free map, made by volunteers · places of January 1, 2026');
  });

  it('writes the first of the month « 1er » in French', () => {
    overwriteGetLocale(() => 'fr');
    expect(openStreetMapDetail('2026-12-01', 'fr')).toBe(
      'La carte libre, faite par des bénévoles · lieux du 1er décembre 2026'
    );
  });

  it('writes the other days as numbers in French', () => {
    overwriteGetLocale(() => 'fr');
    expect(openStreetMapDetail('2026-12-14', 'fr')).toBe('La carte libre, faite par des bénévoles · lieux du 14 décembre 2026');
  });

  it('gives no date without the day of the data', () => {
    expect(openStreetMapDetail(undefined, 'en')).toBe('The free map, made by volunteers');
  });
});
