import { describe, expect, it } from 'vitest';
import {
  allDayToggled,
  type Day,
  EMPTY_WEEK,
  firstOpenCopied,
  mondayCopied,
  openedOrClosed,
  type Week,
  withBreak,
  withoutBreak,
  withTime
} from './opening-week';

const MORNING: Day = [{ from: { hour: 9, minute: 0 }, to: { hour: 12, minute: 0 } }];

const EVENING: Day = [{ from: { hour: 18, minute: 0 }, to: { hour: 23, minute: 30 } }];

const UNSET: Day = [{ from: { minute: 0 }, to: { minute: 0 } }];

const weekWith = (days: Readonly<Record<number, Day>>): Week => ({
  ...EMPTY_WEEK,
  days: EMPTY_WEEK.days.map((day, rank) => days[rank] ?? day)
});

describe('an empty week', () => {
  it('has seven closed days', () => {
    expect(EMPTY_WEEK).toStrictEqual({ days: [[], [], [], [], [], [], []], allDay: false });
  });
});

describe('a touched day', () => {
  it('closes when it was open', () => {
    expect(openedOrClosed(weekWith({ 2: MORNING }), 2)).toStrictEqual(EMPTY_WEEK);
  });

  it('takes the hours of the nearest open day before it', () => {
    expect(openedOrClosed(weekWith({ 0: EVENING, 1: MORNING }), 3).days[3]).toStrictEqual(MORNING);
  });

  it('takes the hours of the nearest open day after it, when none is before', () => {
    expect(openedOrClosed(weekWith({ 4: MORNING, 6: EVENING }), 2).days[2]).toStrictEqual(MORNING);
  });

  it('opens without hours in a closed week', () => {
    expect(openedOrClosed(EMPTY_WEEK, 6).days[6]).toStrictEqual(UNSET);
  });

  it('leaves the other days as they were', () => {
    expect(openedOrClosed(weekWith({ 0: EVENING }), 1).days[0]).toStrictEqual(EVENING);
  });
});

describe('a break', () => {
  it('adds a second range without hours', () => {
    expect(withBreak(weekWith({ 0: MORNING }), 0).days[0]).toStrictEqual([...MORNING, ...UNSET]);
  });

  it('is one a day at most', () => {
    expect(withBreak(withBreak(weekWith({ 0: MORNING }), 0), 0).days[0]).toHaveLength(2);
  });

  it('is not added to a closed day', () => {
    expect(withBreak(EMPTY_WEEK, 0)).toStrictEqual(EMPTY_WEEK);
  });

  it('is not added past sunday', () => {
    expect(withBreak(EMPTY_WEEK, 7)).toStrictEqual(EMPTY_WEEK);
  });

  it('is removed, the first range kept', () => {
    expect(withoutBreak(weekWith({ 0: [...MORNING, ...EVENING] }), 0).days[0]).toStrictEqual(MORNING);
  });
});

describe('a chosen time', () => {
  it('sets the hour of an end of a range', () => {
    expect(withTime(weekWith({ 1: UNSET }), { rank: 1, span: 0, end: 'from', part: 'hour' }, 8).days[1]).toStrictEqual([
      { from: { hour: 8, minute: 0 }, to: { minute: 0 } }
    ]);
  });

  it('sets the minutes of an end without its hour yet', () => {
    expect(withTime(weekWith({ 1: UNSET }), { rank: 1, span: 0, end: 'to', part: 'minute' }, 30).days[1]).toStrictEqual([
      { from: { minute: 0 }, to: { minute: 30 } }
    ]);
  });

  it('sets the minutes of an end of a range', () => {
    expect(withTime(weekWith({ 1: MORNING }), { rank: 1, span: 0, end: 'to', part: 'minute' }, 45).days[1]).toStrictEqual([
      { from: { hour: 9, minute: 0 }, to: { hour: 12, minute: 45 } }
    ]);
  });

  it('sets the second range only', () => {
    expect(
      withTime(weekWith({ 1: [...MORNING, ...UNSET] }), { rank: 1, span: 1, end: 'from', part: 'hour' }, 14).days[1]
    ).toStrictEqual([...MORNING, { from: { hour: 14, minute: 0 }, to: { minute: 0 } }]);
  });

  it('closes at midnight sharp at 24', () => {
    expect(withTime(weekWith({ 1: EVENING }), { rank: 1, span: 0, end: 'to', part: 'hour' }, 24).days[1]).toStrictEqual([
      { from: { hour: 18, minute: 0 }, to: { hour: 24, minute: 0 } }
    ]);
  });

  it('leaves the other days as they were', () => {
    expect(
      withTime(weekWith({ 0: EVENING, 1: MORNING }), { rank: 1, span: 0, end: 'to', part: 'hour' }, 13).days[0]
    ).toStrictEqual(EVENING);
  });
});

describe('the tools', () => {
  it('copy monday onto tuesday to friday', () => {
    expect(mondayCopied(weekWith({ 0: MORNING, 5: EVENING }))).toStrictEqual(
      weekWith({ 0: MORNING, 1: MORNING, 2: MORNING, 3: MORNING, 4: MORNING, 5: EVENING })
    );
  });

  it('copy the first open day onto the open days only', () => {
    expect(firstOpenCopied(weekWith({ 1: MORNING, 3: EVENING }))).toStrictEqual(weekWith({ 1: MORNING, 3: MORNING }));
  });

  it('leave a closed week closed', () => {
    expect(firstOpenCopied(EMPTY_WEEK)).toStrictEqual(EMPTY_WEEK);
  });

  it('turn a week open all day', () => {
    expect(allDayToggled(EMPTY_WEEK).allDay).toBe(true);
  });

  it('give the week back when all day is touched again', () => {
    expect(allDayToggled(allDayToggled(weekWith({ 0: MORNING })))).toStrictEqual(weekWith({ 0: MORNING }));
  });
});
