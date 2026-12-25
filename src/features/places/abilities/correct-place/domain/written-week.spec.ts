import { describe, expect, it } from 'vitest';
import { type Day, EMPTY_WEEK, type Span, type Week } from './opening-week';
import { checkedWeek, previewOf } from './written-week';

const span = (from: readonly [number?, number?], to: readonly [number?, number?]): Span => ({
  from: from[0] === undefined ? { minute: from[1] ?? 0 } : { hour: from[0], minute: from[1] ?? 0 },
  to: to[0] === undefined ? { minute: to[1] ?? 0 } : { hour: to[0], minute: to[1] ?? 0 }
});

const weekWith = (days: Readonly<Record<number, Day>>): Week => ({
  ...EMPTY_WEEK,
  days: EMPTY_WEEK.days.map((day, rank) => days[rank] ?? day)
});

const DAY: Day = [span([9], [19])];

const everyDay = (day: Day): Readonly<Record<number, Day>> => ({ ...EMPTY_WEEK.days.map(() => day) });

describe('a written week', () => {
  it.each([
    { days: { 0: DAY }, written: 'Mo 09:00-19:00' },
    { days: { 0: DAY, 1: DAY }, written: 'Mo,Tu 09:00-19:00' },
    { days: { 0: DAY, 1: DAY, 2: DAY }, written: 'Mo-We 09:00-19:00' },
    { days: { 0: DAY, 2: DAY }, written: 'Mo 09:00-19:00; We 09:00-19:00' },
    { days: { 2: DAY, 3: DAY }, written: 'We,Th 09:00-19:00' },
    { days: { 5: [span([9, 5], [12, 30]), span([14], [16, 45])] }, written: 'Sa 09:05-12:30,14:00-16:45' },
    { days: { 6: [span([22], [0])] }, written: 'Su 22:00-24:00' },
    { days: { 6: [span([0], [24])] }, written: 'Su 00:00-24:00' },
    { days: { 4: [span([19], [2])] }, written: 'Fr 19:00-02:00' },
    { days: { 4: [span([19], [2])], 5: [span([19], [3])] }, written: 'Fr 19:00-02:00, Sa 19:00-03:00' },
    { days: { 0: [span([9], [12]), span([19], [2])], 1: DAY }, written: 'Mo 09:00-12:00,19:00-02:00, Tu 09:00-19:00' },
    { days: { 4: [span([19], [2])], 6: DAY }, written: 'Fr 19:00-02:00; Su 09:00-19:00' },
    { days: { 4: [span([19], [0])], 5: DAY }, written: 'Fr 19:00-24:00; Sa 09:00-19:00' }
  ])('is $written', ({ days, written }) => {
    expect(checkedWeek(weekWith(days))).toStrictEqual({ status: 'checked', value: written });
  });

  it('is 24/7 when open all day', () => {
    expect(checkedWeek({ ...weekWith({ 0: DAY }), allDay: true })).toStrictEqual({ status: 'checked', value: '24/7' });
  });
});

describe('a checked week', () => {
  it('is written when its ranges are complete', () => {
    expect(checkedWeek(weekWith({ 0: DAY }))).toStrictEqual({ status: 'checked', value: 'Mo 09:00-19:00' });
  });

  it('is open all day whatever its days', () => {
    expect(checkedWeek({ ...EMPTY_WEEK, allDay: true })).toStrictEqual({ status: 'checked', value: '24/7' });
  });

  it.each([
    { case: 'every day closed', days: {}, why: 'closed week' },
    { case: 'an opening without its hour', days: { 0: [span([], [19])] }, why: 'incomplete' },
    { case: 'a closing without its hour', days: { 0: [span([9], [])] }, why: 'incomplete' },
    { case: 'a range that opens and closes at once', days: { 0: [span([9], [9])] }, why: 'incomplete' },
    { case: 'a break without its hours', days: { 0: [...DAY, span([], [])] }, why: 'incomplete' },
    {
      case: 'a range that opens and closes at once before a break',
      days: { 0: [span([9], [9]), span([10], [12])] },
      why: 'incomplete'
    },
    { case: 'a break inside the range', days: { 0: [span([9], [14]), span([12], [19])] }, why: 'overlap' },
    { case: 'a break before the range', days: { 0: [span([12], [19]), span([9], [14])] }, why: 'overlap' },
    { case: 'a break inside a night', days: { 0: [span([20], [3]), span([22], [23])] }, why: 'overlap' },
    { case: 'a range ending as the break opens', days: { 0: [span([9], [12]), span([11, 59], [13])] }, why: 'overlap' },
    { case: 'a night running into the next day', days: { 4: [span([19], [2])], 5: [span([1], [12])] }, why: 'overlap of days' },
    {
      case: 'a night of Sunday running into Monday',
      days: { 0: [span([1], [12])], 6: [span([19], [2])] },
      why: 'overlap of days'
    },
    {
      case: 'a night running into the break of the next day',
      days: { 4: [span([9], [12]), span([19], [2])], 5: [span([14], [18]), span([1, 45], [3])] },
      why: 'overlap of days'
    },
    {
      case: 'every day alike, each running into the next',
      days: everyDay([span([9], [12]), span([20], [10])]),
      why: 'overlap of days'
    },
    { case: 'a night before a day without its hours', days: { 4: [span([19], [2])], 5: [span([1], [])] }, why: 'incomplete' }
  ])('is refused with $case', ({ days, why }) => {
    expect(checkedWeek(weekWith(days))).toStrictEqual({ status: 'refused', why });
  });

  it.each([
    { case: 'a break after the range', days: { 0: [span([9], [12]), span([12], [19])] } },
    { case: 'a break ending as the range opens', days: { 0: [span([14], [18]), span([10], [14])] } },
    { case: 'a break before a night', days: { 0: [span([20], [3]), span([10], [12])] } },
    { case: 'a night after the morning', days: { 0: [span([10], [12]), span([20], [3])] } },
    { case: 'a night ending as the next day opens', days: { 4: [span([19], [2])], 5: [span([2], [12])] } },
    { case: 'a night ending at midnight as the next day opens', days: { 4: [span([19], [0])], 5: [span([0], [12])] } },
    { case: 'a night two days before an early opening', days: { 4: [span([19], [2])], 6: [span([1], [12])] } },
    { case: 'a night the day after an early opening', days: { 4: [span([1], [12])], 5: [span([19], [2])] } },
    { case: 'every day alike, each closing in the night', days: everyDay([span([7], [2])]) }
  ])('is kept with $case', ({ days }) => {
    expect(checkedWeek(weekWith(days)).status).toBe('checked');
  });
});

describe('the preview of a week', () => {
  it('groups the days that follow each other with the same ranges, closed ones included', () => {
    expect(previewOf(weekWith({ 0: DAY, 1: DAY, 3: [span([10], [0])] }))).toStrictEqual([
      { first: 0, last: 1, ranges: [{ from: 540, to: 1140 }] },
      { first: 2, last: 2, ranges: [] },
      { first: 3, last: 3, ranges: [{ from: 600, to: 1440 }] },
      { first: 4, last: 6, ranges: [] }
    ]);
  });

  it('leaves out an hour not chosen yet', () => {
    expect(previewOf(weekWith({ 0: [span([], [19])] }))[0]?.ranges).toStrictEqual([{ to: 1140 }]);
  });

  it('leaves out a closing not chosen yet', () => {
    expect(previewOf(weekWith({ 0: [span([9], [])] }))[0]?.ranges).toStrictEqual([{ from: 540 }]);
  });
});
