import { describe, expect, it } from 'vitest';
import type { Filters } from '../../domain/filtered-places';
import type { WallClock } from '../../domain/moments';
import { apartButtonOf, dayChoiceOf, filteredLineOf, filterNameOf, hourOf, momentLabelOf } from './list-filters.presenter';

const MONDAY: WallClock = { weekday: 1, minutes: 600 };

const SATURDAY: WallClock = { weekday: 6, minutes: 600 };

const NONE: Filters = { when: undefined, active: [], apartShown: false, offered: [], matching: 12, apart: [], apartCount: 0 };

describe('the names of the filters', () => {
  it('name a table filter', () => {
    expect(filterNameOf('wheelchair')).toBe('Wheelchair accessible');
  });

  it('write an hour on the hour', () => {
    expect(hourOf(1200)).toBe('20:00');
  });

  it('write an hour and its minutes', () => {
    expect(hourOf(750)).toBe('12:30');
  });

  it('write the minutes in two digits', () => {
    expect(hourOf(1265)).toBe('21:05');
  });

  it('write an hour of the night', () => {
    expect(hourOf(90)).toBe('1:30');
  });
});

describe('the days offered', () => {
  it('call the first day today', () => {
    expect(dayChoiceOf(MONDAY, 0)).toBe('Today');
  });

  it('call the second day tomorrow', () => {
    expect(dayChoiceOf(MONDAY, 1)).toBe('Tomorrow');
  });

  it('name the other days with a capital', () => {
    expect(dayChoiceOf(MONDAY, 2)).toBe('Wednesday');
  });

  it('name the days of the next week', () => {
    expect(dayChoiceOf(SATURDAY, 2)).toBe('Monday');
  });
});

describe('the moment shown on its filter', () => {
  it('offer a moment before one is chosen', () => {
    expect(momentLabelOf(undefined, MONDAY)).toBe('Open at…');
  });

  it('offer a moment while open now is chosen', () => {
    expect(momentLabelOf({ kind: 'now' }, MONDAY)).toBe('Open at…');
  });

  it('call an hour of the evening tonight', () => {
    expect(momentLabelOf({ kind: 'at', daysAhead: 0, minutes: 1200 }, MONDAY)).toBe('Tonight 20:00');
  });

  it('call the evening from six', () => {
    expect(momentLabelOf({ kind: 'at', daysAhead: 0, minutes: 1080 }, MONDAY)).toBe('Tonight 18:00');
  });

  it('call an hour of the day today', () => {
    expect(momentLabelOf({ kind: 'at', daysAhead: 0, minutes: 750 }, MONDAY)).toBe('Today 12:30');
  });

  it('call the next day tomorrow', () => {
    expect(momentLabelOf({ kind: 'at', daysAhead: 1, minutes: 750 }, MONDAY)).toBe('Tomorrow 12:30');
  });

  it('name a later day', () => {
    expect(momentLabelOf({ kind: 'at', daysAhead: 6, minutes: 1200 }, MONDAY)).toBe('Sunday 20:00');
  });
});

describe('the line under the title, with a table filter', () => {
  it('count the places with a terrace', () => {
    expect(filteredLineOf({ ...NONE, active: ['terrace'] }, MONDAY)).toBe('12 places with a terrace');
  });

  it('join the criteria with commas', () => {
    expect(filteredLineOf({ ...NONE, active: ['terrace', 'vegetarian'] }, MONDAY)).toBe('12 places with a terrace, vegetarian');
  });

  it('add the moment to the criteria', () => {
    expect(
      filteredLineOf({ ...NONE, active: ['terrace'], when: { kind: 'at', daysAhead: 0, minutes: 1200 }, matching: 5 }, MONDAY)
    ).toBe('5 places with a terrace, open tonight at 20:00');
  });

  it('write a single place in the singular', () => {
    expect(filteredLineOf({ ...NONE, active: ['takeaway'], matching: 1 }, MONDAY)).toBe('1 place with takeaway');
  });

  it('write no place in the singular', () => {
    expect(filteredLineOf({ ...NONE, active: ['wheelchair'], matching: 0 }, MONDAY)).toBe('0 place wheelchair accessible');
  });
});

describe('the line under the title, with a moment', () => {
  it('count the places open now', () => {
    expect(filteredLineOf({ ...NONE, when: { kind: 'now' }, matching: 8 }, MONDAY)).toBe('8 places open now');
  });

  it('count a single place open', () => {
    expect(filteredLineOf({ ...NONE, when: { kind: 'now' }, matching: 1 }, MONDAY)).toBe('1 place open now');
  });

  it('say no place is open at the moment', () => {
    expect(filteredLineOf({ ...NONE, when: { kind: 'at', daysAhead: 1, minutes: 750 }, matching: 0 }, MONDAY)).toBe(
      'No place open tomorrow at 12:30 in this area'
    );
  });

  it('call six in the evening tonight', () => {
    expect(filteredLineOf({ ...NONE, when: { kind: 'at', daysAhead: 0, minutes: 1080 } }, MONDAY)).toBe(
      '12 places open tonight at 18:00'
    );
  });

  it('say the places open today', () => {
    expect(filteredLineOf({ ...NONE, when: { kind: 'at', daysAhead: 0, minutes: 750 } }, MONDAY)).toBe(
      '12 places open today at 12:30'
    );
  });

  it('say the places open on a later day', () => {
    expect(filteredLineOf({ ...NONE, when: { kind: 'at', daysAhead: 3, minutes: 1200 } }, MONDAY)).toBe(
      '12 places open on Thursday at 20:00'
    );
  });

  it('say nothing of a list without filter', () => {
    expect(filteredLineOf(NONE, MONDAY)).toBeUndefined();
  });
});

describe('the button of a single place set apart', () => {
  it.each([
    ['offers the place whose hours are unknown', false, [], 'Show the place with unknown hours'],
    ['hides the place whose hours are unknown', true, [], 'Hide the place with unknown hours'],
    ['offers the place without information', false, ['terrace'], 'Show the place without information'],
    ['hides the place without information', true, ['terrace'], 'Hide the place without information']
  ] as const)('%s', (_, apartShown, active, label) => {
    expect(apartButtonOf({ ...NONE, active, apartCount: 1, apartShown })?.label).toBe(label);
  });
});

describe('the button of the places set apart', () => {
  it('show nothing when no place is set apart', () => {
    expect(apartButtonOf({ ...NONE, when: { kind: 'now' } })).toBeUndefined();
  });

  it('offer the places whose hours are unknown', () => {
    expect(apartButtonOf({ ...NONE, when: { kind: 'now' }, apartCount: 3 })).toEqual({
      label: 'Show the 3 places with unknown hours',
      note: 'Hours unknown: some may be open.'
    });
  });

  it('hide the places whose hours are unknown', () => {
    expect(apartButtonOf({ ...NONE, when: { kind: 'now' }, apartCount: 3, apartShown: true })?.label).toBe(
      'Hide the 3 places with unknown hours'
    );
  });

  it('offer the places without a word on their terrace', () => {
    expect(apartButtonOf({ ...NONE, active: ['terrace'], apartCount: 2 })).toEqual({
      label: 'Show the 2 places without information',
      note: 'Terrace not told for these places.'
    });
  });

  it('hide the places without information', () => {
    expect(apartButtonOf({ ...NONE, active: ['terrace'], apartCount: 2, apartShown: true })?.label).toBe(
      'Hide the 2 places without information'
    );
  });

  it('say information is missing for several filters', () => {
    expect(apartButtonOf({ ...NONE, active: ['terrace', 'takeaway'], apartCount: 2 })?.note).toBe(
      'Information missing for these places.'
    );
  });

  it('say information is missing for a filter and a moment', () => {
    expect(apartButtonOf({ ...NONE, active: ['vegetarian'], when: { kind: 'now' }, apartCount: 2 })?.note).toBe(
      'Information missing for these places.'
    );
  });
});
