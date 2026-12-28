import { firstValueFrom, lastValueFrom, of, take, toArray } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import { EMPTY_WEEK, type Week } from '../../domain/opening-week';
import { parsedHours } from '../../domain/read-week';
import { dayNameOf, hoursShownOf, type LoadParser, previewTextOf, shortDayOf } from './hours-text.presenter';

const LOADED: LoadParser = () => Promise.resolve({ readableHours: parsedHours });

const NINE_TO_NOON: Week = {
  ...EMPTY_WEEK,
  days: EMPTY_WEEK.days.map((day, rank) => (rank < 2 ? [{ from: { hour: 9, minute: 0 }, to: { hour: 12, minute: 30 } }] : day))
};

describe('the preview of a week', () => {
  it('writes the days and their ranges in plain words', () => {
    expect(previewTextOf(NINE_TO_NOON)).toBe('Mon–Tue 9:00–12:30 · Wed–Sun closed');
  });

  it('writes a break', () => {
    expect(
      previewTextOf({
        ...EMPTY_WEEK,
        days: EMPTY_WEEK.days.map((day, rank) =>
          rank === 6
            ? [
                { from: { hour: 9, minute: 0 }, to: { hour: 12, minute: 0 } },
                { from: { hour: 14, minute: 0 }, to: { minute: 0 } }
              ]
            : day
        )
      })
    ).toBe('Mon–Sat closed · Sun 9:00–12:00 and 14:00–…');
  });

  it('writes minutes with two digits', () => {
    expect(
      previewTextOf({
        ...EMPTY_WEEK,
        days: EMPTY_WEEK.days.map((day, rank) =>
          rank === 0 ? [{ from: { hour: 9, minute: 5 }, to: { hour: 12, minute: 0 } }] : day
        )
      })
    ).toBe('Mon 9:05–12:00 · Tue–Sun closed');
  });

  it('says a week open all day', () => {
    expect(previewTextOf({ ...NINE_TO_NOON, allDay: true })).toBe('Open 24 hours, 7 days a week');
  });
});

describe('the names of the days', () => {
  it('are short in the preview', () => {
    expect(shortDayOf(6)).toBe('Sun');
  });

  it('are whole in the labels', () => {
    expect(dayNameOf(6)).toBe('Sunday');
  });

  it('are empty past sunday in the preview', () => {
    expect(shortDayOf(7)).toBe('');
  });

  it('are empty past sunday in the labels', () => {
    expect(dayNameOf(7)).toBe('');
  });
});

const LOCALE = getLocale;

describe('the preview of a week in French', () => {
  beforeEach(() => {
    overwriteGetLocale(() => 'fr');
  });

  afterEach(() => {
    overwriteGetLocale(LOCALE);
  });

  it('writes whole hours without minutes, with non-breaking spaces', () => {
    expect(previewTextOf(NINE_TO_NOON)).toBe('Lun–Mar 9\u00a0h–12\u00a0h\u00a030 · Mer–Dim fermé');
  });
});

describe('the opening hours shown', () => {
  it('start empty', async () => {
    expect(await firstValueFrom(hoursShownOf(LOADED, 'Mo 09:00-12:00', of({}), 'FR'))).toStrictEqual({});
  });

  it('give the hours of the place and of the draft', async () => {
    expect(
      await lastValueFrom(hoursShownOf(LOADED, 'Mo 09:00-12:00', of({ openingHours: 'Tu 10:00-11:00' }), 'FR'))
    ).toStrictEqual({
      base: 'Mon 9:00–12:00 · Tue–Sun closed',
      draft: 'Mon closed · Tue 10:00–11:00 · Wed–Sun closed'
    });
  });

  it('give nothing for a place without hours nor draft', async () => {
    expect(await lastValueFrom(hoursShownOf(LOADED, undefined, of({}), 'FR'))).toStrictEqual({
      base: undefined,
      draft: undefined
    });
  });

  it('say hours cannot be read', async () => {
    expect(
      await lastValueFrom(
        hoursShownOf(() => Promise.resolve({ readableHours: () => undefined }), '9h-18h sauf dimanche', of({}), 'FR')
      )
    ).toStrictEqual({
      base: 'Opening hours cannot be read',
      draft: undefined
    });
  });

  it('read a draft once while it stays the same', async () => {
    expect(
      await lastValueFrom(
        hoursShownOf(
          LOADED,
          undefined,
          of({ openingHours: 'Mo 09:00-12:00' }, { openingHours: 'Mo 09:00-12:00', name: 'B' }),
          'FR'
        ).pipe(take(3), toArray())
      )
    ).toHaveLength(2);
  });
});
