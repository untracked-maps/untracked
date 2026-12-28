import { describe, expect, it } from 'vitest';
import { EMPTY_WEEK } from './opening-week';
import { parsedHours, readWeek } from './read-week';

const UNREADABLE = ['', 'Mo-Sa 10:00-19:00; Mo +1 day off', '9h-18h sauf dimanche'];

const read = readWeek((value, country) => (UNREADABLE.includes(value) ? undefined : parsedHours(value, country)));

const at = (hour: number, minute = 0): { readonly hour: number; readonly minute: number } => ({ hour, minute });

describe('the opening hours of a place read as a week', () => {
  it('give the ranges of each day', () => {
    expect(read('Mo 09:00-12:00,14:15-19:00', 'FR').week.days[0]).toStrictEqual([
      { from: at(9), to: at(12) },
      { from: at(14, 15), to: at(19) }
    ]);
  });

  it('leave the other days closed', () => {
    expect(read('Mo 09:00-12:00', 'FR').week.days.slice(1)).toStrictEqual([[], [], [], [], [], []]);
  });

  it('keep an evening that ends after midnight on the day it began', () => {
    expect(read('Fr 19:00-02:00', 'FR').week.days.slice(4, 6)).toStrictEqual([[{ from: at(19), to: at(2) }], []]);
  });

  it('close after midnight on the day they began', () => {
    expect(read('Fr 19:00-00:30', 'FR').week.days[4]).toStrictEqual([{ from: at(19), to: at(0, 30) }]);
  });

  it('open at midnight on the day they open', () => {
    expect(read('Tu 00:00-02:00', 'FR').week.days.slice(0, 2)).toStrictEqual([[], [{ from: at(0), to: at(2) }]]);
  });
});

describe('the nights of the end of a week', () => {
  it('stay on the Sunday they began', () => {
    expect(read('Mo-Su 07:00-02:00', 'FR').week.days[6]).toStrictEqual([{ from: at(7), to: at(2) }]);
  });

  it('are left out of the Monday they end on', () => {
    expect(read('Mo-Su 07:00-02:00', 'FR').week.days[0]).toStrictEqual([{ from: at(7), to: at(2) }]);
  });
});

describe('the opening hours of a place that run a whole day or more', () => {
  it('leave its hours to the day after a whole day', () => {
    expect(read('Sa 00:00-24:00; Su 00:00-09:00', 'FR').week.days.slice(5)).toStrictEqual([
      [{ from: at(0), to: at(24) }],
      [{ from: at(0), to: at(9) }]
    ]);
  });

  it('leave the day after a whole day closed', () => {
    expect(read('Sa 00:00-24:00', 'FR').week.days[6]).toStrictEqual([]);
  });

  it('leave its hours to the Monday after a whole Sunday', () => {
    expect(read('Su 00:00-24:00; Mo 00:00-09:00', 'FR').week.days[0]).toStrictEqual([{ from: at(0), to: at(9) }]);
  });

  it('close at 24 on the day before a whole day', () => {
    expect(read('Fr 20:00-24:00; Sa 00:00-24:00', 'FR').week.days[4]).toStrictEqual([{ from: at(20), to: at(24) }]);
  });

  it('are cut at midnight when a night ends once the next day has opened', () => {
    expect(read('Fr 09:00-02:00, Sa 01:00-09:00', 'FR').week.days.slice(4, 6)).toStrictEqual([
      [{ from: at(9), to: at(24) }],
      [{ from: at(0), to: at(9) }]
    ]);
  });
});

describe('the opening hours of a place read as whole days', () => {
  it('close at 24 at midnight', () => {
    expect(read('Sa 20:00-24:00', 'FR').week.days[5]).toStrictEqual([{ from: at(20), to: at(24) }]);
  });

  it('give a whole day from 0 to 24', () => {
    expect(read('Su 00:00-24:00', 'FR').week.days[6]).toStrictEqual([{ from: at(0), to: at(24) }]);
  });

  it('give a day whole when its range runs past midnight', () => {
    expect(read('Mo 00:00-26:00', 'FR').week.days[0]).toStrictEqual([{ from: at(0), to: at(24) }]);
  });

  it('give the last day whole when open all the time', () => {
    expect(read('24/7', 'FR').week.days[6]).toStrictEqual([{ from: at(0), to: at(24) }]);
  });

  it('give a day whole among days open otherwise', () => {
    expect(read('Mo-We 00:00-24:00; Fr 09:00-12:00', 'FR').week.days[1]).toStrictEqual([{ from: at(0), to: at(24) }]);
  });

  it('give each day whole when open all the time', () => {
    expect(read('24/7', 'FR').week.days[3]).toStrictEqual([{ from: at(0), to: at(24) }]);
  });
});

describe('the opening hours of a place open all the time', () => {
  it('are open all day when written 24/7', () => {
    expect(read(' 24/7 ', 'FR').week.allDay).toBe(true);
  });

  it('are not open all day when written by day', () => {
    expect(read('Mo-Su 00:00-24:00', 'FR').week.allDay).toBe(false);
  });
});

describe('the opening hours of a place out of the editor', () => {
  it('keep two ranges a day at most', () => {
    expect(read('Mo 08:00-09:00,10:00-11:00,12:00-13:00', 'FR').week.days[0]).toHaveLength(2);
  });

  it('close an uncertain day', () => {
    expect(read('Mo-Sa 10:00-19:00; Su unknown', 'FR').week.days[6]).toStrictEqual([]);
  });

  it('tell they spoke of public holidays', () => {
    expect(read('Mo-Sa 10:00-19:00; PH off', 'FR').holidays).toBe(true);
  });

  it('do not tell of public holidays when they do not speak of them', () => {
    expect(read('Mo-Sa 10:00-19:00', 'FR').holidays).toBe(false);
  });

  it('are readable when the editor shows them', () => {
    expect(read('Mo-Sa 10:00-19:00', 'FR').readable).toBe(true);
  });

  it('are read without a country when they do not need it', () => {
    expect(read('Mo 10:00-19:00').week.days[0]).toHaveLength(1);
  });
});

describe('the details of the opening hours of a place out of the editor', () => {
  it.each([
    { detail: 'seasons', value: 'Apr-Sep 10:00-18:30; Oct-Mar 10:00-18:00' },
    { detail: 'a closing date', value: 'Mo-Su 10:00-18:00; May 01 off' },
    { detail: 'a year', value: 'Mo-Su 10:00-18:00; 2028 Jan 05 off' },
    { detail: 'alternate weeks', value: 'week 1-53/2 Mo 10:00-12:00' },
    { detail: 'a day of the month', value: 'Mo[1] 10:00-12:00' },
    { detail: 'the sun', value: 'Mo-Su sunrise-sunset' },
    { detail: 'the dusk', value: 'Mo-Su 08:00-dusk' },
    { detail: 'a comment', value: 'Mo 10:00-12:00 open "ring the bell"' },
    { detail: 'an uncertain day', value: 'Mo-Sa 10:00-19:00; Su unknown' },
    { detail: 'an open end', value: 'Mo 17:00+' },
    { detail: 'a third range', value: 'Mo 08:00-09:00,10:00-11:00,12:00-13:00' },
    { detail: 'a date beside public holidays', value: 'Mo-Sa 10:00-19:00; PH off; May 02 off' },
    { detail: 'the day after a public holiday', value: 'Mo-Sa 10:00-19:00; PH +1 day off' }
  ])('are told when they speak of $detail', ({ value }) => {
    expect(read(value, 'FR').simplified).toBe(true);
  });

  it.each([
    { hours: 'the same every week', value: 'Mo-Sa 07:00-20:00; Su 08:00-19:00' },
    { hours: 'open after midnight', value: 'Mo-Su 07:00-02:00' },
    { hours: 'open all the time', value: '24/7' },
    { hours: 'closed on public holidays', value: 'Mo-Sa 10:00-19:00; PH off' },
    { hours: 'open on public holidays', value: 'Mo-Sa 10:00-19:00; PH 10:00-12:00' },
    { hours: 'the same on public holidays', value: 'Mo-Sa,PH 10:00-19:00' },
    { hours: 'never open', value: 'off' }
  ])('are not told when $hours', ({ value }) => {
    expect(read(value, 'FR').simplified).toBe(false);
  });
});

describe('the opening hours of a place not read', () => {
  it('give an empty week when they cannot be read', () => {
    expect(read('9h-18h sauf dimanche', 'FR')).toStrictEqual({
      week: EMPTY_WEEK,
      holidays: false,
      simplified: false,
      readable: false
    });
  });

  it('give an empty week when the place has none', () => {
    expect(read(undefined, 'FR')).toStrictEqual({ week: EMPTY_WEEK, holidays: false, simplified: false, readable: true });
  });
});
