import { describe, expect, it } from 'vitest';
import type { Filters } from '../../domain/filtered-places';
import type { WallClock } from '../../domain/moments';
import { filteredLineOf, momentLabelOf } from './list-filters.presenter';

const MONDAY: WallClock = { weekday: 1, minutes: 600 };

const NONE: Filters = { when: undefined, active: [], apartShown: false, offered: [], matching: 1, apart: [], apartCount: 0 };

describe('a whole day chosen', () => {
  it('is labelled with that day', () => {
    expect(momentLabelOf({ kind: 'day', daysAhead: 3 }, MONDAY)).toBe('Thursday');
  });

  it('counts the places open that day', () => {
    expect(filteredLineOf({ ...NONE, when: { kind: 'day', daysAhead: 3 }, matching: 12 }, MONDAY)).toBe(
      '12 places open on Thursday'
    );
  });

  it('counts the places open today', () => {
    expect(filteredLineOf({ ...NONE, when: { kind: 'day', daysAhead: 0 }, matching: 12 }, MONDAY)).toBe('12 places open today');
  });

  it('counts the places open tomorrow', () => {
    expect(filteredLineOf({ ...NONE, when: { kind: 'day', daysAhead: 1 }, matching: 12 }, MONDAY)).toBe(
      '12 places open tomorrow'
    );
  });
});
