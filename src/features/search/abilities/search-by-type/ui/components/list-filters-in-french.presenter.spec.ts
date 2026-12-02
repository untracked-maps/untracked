import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import type { Filters } from '../../domain/filtered-places';
import { filteredLineOf, hourOf } from './list-filters.presenter';

const MONDAY = { weekday: 1, minutes: 600 };

const NONE: Filters = { when: undefined, active: [], apartShown: false, offered: [], matching: 1, apart: [], apartCount: 0 };

const LOCALE = getLocale;

describe('the filters of a list in French', () => {
  beforeEach(() => {
    overwriteGetLocale(() => 'fr');
  });

  afterEach(() => {
    overwriteGetLocale(LOCALE);
  });

  it('write an hour on the hour without minutes', () => {
    expect(hourOf(1200)).toBe('20 h');
  });

  it('write a single place open in the singular', () => {
    expect(filteredLineOf({ ...NONE, when: { kind: 'at', daysAhead: 0, minutes: 1200 }, matching: 1 }, MONDAY)).toBe(
      '1 lieu ouvert ce soir à 20 h'
    );
  });
});
