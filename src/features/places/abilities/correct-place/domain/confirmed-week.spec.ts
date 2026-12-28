import { describe, expect, it } from 'vitest';
import { confirmedWeek } from './confirmed-week';
import { EMPTY_WEEK, openedOrClosed, type Week } from './opening-week';
import { type ParseHours, parsedHours, readWeek } from './read-week';

const SEASONS = 'Apr-Sep 10:00-18:30; Oct-Mar 10:00-18:00';

const UNREADABLE = ['', '9h-18h sauf dimanche'];

const parse: ParseHours = (value, country) => (UNREADABLE.includes(value) ? undefined : parsedHours(value, country));

const confirmed = confirmedWeek(parse);

const weekOf = (value: string): Week => readWeek(parse)(value, 'FR').week;

describe('a confirmed week', () => {
  it('keeps the opening hours it was read from', () => {
    expect(confirmed(weekOf(SEASONS), [SEASONS], 'FR')).toStrictEqual({ status: 'checked', value: SEASONS });
  });

  it('keeps the opening hours of a place never open', () => {
    expect(confirmed(weekOf('off'), ['off'], 'FR')).toStrictEqual({ status: 'checked', value: 'off' });
  });

  it('is written when it differs from them', () => {
    expect(confirmed(openedOrClosed(weekOf(SEASONS), 6), [SEASONS], 'FR')).toStrictEqual({
      status: 'checked',
      value: 'Mo-Sa 10:00-18:00'
    });
  });

  it('takes back the first opening hours it equals', () => {
    expect(confirmed(weekOf('Mo-Su 10:00-18:00'), [SEASONS, 'Mo-Su 10:00-18:00'], 'FR')).toStrictEqual({
      status: 'checked',
      value: SEASONS
    });
  });

  it('takes back the opening hours that need the country to be read', () => {
    expect(confirmed(weekOf('Mo 10:00-18:00'), ['Mo 10:00-18:00; PH off'], 'FR')).toStrictEqual({
      status: 'checked',
      value: 'Mo 10:00-18:00; PH off'
    });
  });

  it('is refused when empty beside opening hours that cannot be read', () => {
    expect(confirmed(EMPTY_WEEK, ['9h-18h sauf dimanche'], 'FR')).toStrictEqual({ status: 'refused', why: 'closed week' });
  });

  it('keeps the hours of a place never open beside none', () => {
    expect(confirmed(EMPTY_WEEK, [undefined, 'off'], 'FR')).toStrictEqual({ status: 'checked', value: 'off' });
  });

  it('is refused when empty without opening hours', () => {
    expect(confirmed(EMPTY_WEEK, [undefined], 'FR')).toStrictEqual({ status: 'refused', why: 'closed week' });
  });
});
