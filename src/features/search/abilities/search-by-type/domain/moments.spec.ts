import { describe, expect, it } from 'vitest';
import { DAY_CHOICES, dayAndHourOf, hourChoicesWith, laterOf, type WallClock, whenOf } from './moments';

const HALF_HOURS = hourChoicesWith(undefined);

const MORNING: WallClock = { weekday: 1, minutes: 600 };

const HALF_PAST_NOON: WallClock = { weekday: 1, minutes: 750 };

const AFTER_LUNCH: WallClock = { weekday: 1, minutes: 751 };

const EVENING: WallClock = { weekday: 1, minutes: 1200 };

describe('the moment chosen', () => {
  it('is now', () => {
    expect(whenOf('now', MORNING)).toEqual({ kind: 'now' });
  });

  it('is half past twelve today for lunch in the morning', () => {
    expect(whenOf('noon', MORNING)).toEqual({ kind: 'at', daysAhead: 0, minutes: 750 });
  });

  it('is still today at half past twelve', () => {
    expect(whenOf('noon', HALF_PAST_NOON)).toEqual({ kind: 'at', daysAhead: 0, minutes: 750 });
  });

  it('is tomorrow for lunch once half past twelve has passed', () => {
    expect(whenOf('noon', AFTER_LUNCH)).toEqual({ kind: 'at', daysAhead: 1, minutes: 750 });
  });

  it('is eight tonight before eight', () => {
    expect(whenOf('tonight', MORNING)).toEqual({ kind: 'at', daysAhead: 0, minutes: 1200 });
  });

  it('is now tonight from eight', () => {
    expect(whenOf('tonight', EVENING)).toEqual({ kind: 'now' });
  });

  it('is eight tomorrow night', () => {
    expect(whenOf('tomorrow-night', EVENING)).toEqual({ kind: 'at', daysAhead: 1, minutes: 1200 });
  });

  it('is the day and the hour chosen', () => {
    expect(whenOf({ day: 2, minutes: 1170 }, MORNING)).toEqual({ kind: 'at', daysAhead: 2, minutes: 1170 });
  });

  it('counts six on the day chosen', () => {
    expect(whenOf({ day: 2, minutes: 360 }, MORNING)).toEqual({ kind: 'at', daysAhead: 2, minutes: 360 });
  });

  it('counts an hour before six for the night after the day chosen', () => {
    expect(whenOf({ day: 2, minutes: 90 }, MORNING)).toEqual({ kind: 'at', daysAhead: 3, minutes: 90 });
  });
});

describe('the choices of a moment', () => {
  it('offer seven days from today', () => {
    expect(DAY_CHOICES).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('offer forty-four half hours', () => {
    expect(HALF_HOURS).toHaveLength(44);
  });

  it('start at six', () => {
    expect(HALF_HOURS[0]).toBe(360);
  });

  it('end at half past three in the night', () => {
    expect(HALF_HOURS.at(-1)).toBe(210);
  });

  it('go from half past eleven to midnight', () => {
    expect(HALF_HOURS.slice(35, 37)).toEqual([1410, 0]);
  });
});

describe('the choices of an hour', () => {
  it('hold a half hour only once', () => {
    expect(hourChoicesWith(1290)).toEqual(HALF_HOURS);
  });

  it('put an hour between two half hours at its place', () => {
    expect(hourChoicesWith(1275).slice(30, 33)).toEqual([1260, 1275, 1290]);
  });

  it('put an hour of the night after midnight', () => {
    expect(hourChoicesWith(15).slice(36, 39)).toEqual([0, 15, 30]);
  });

  it('end with an hour later than the last half hour', () => {
    expect(hourChoicesWith(300).at(-1)).toBe(300);
  });
});

describe('the day and the hour shown for a moment', () => {
  it('are eight tonight when no moment is chosen', () => {
    expect(dayAndHourOf(undefined)).toEqual({ day: 0, minutes: 1200 });
  });

  it('are eight tonight when the moment is now', () => {
    expect(dayAndHourOf({ kind: 'now' })).toEqual({ day: 0, minutes: 1200 });
  });

  it('are those of the moment', () => {
    expect(dayAndHourOf({ kind: 'at', daysAhead: 2, minutes: 1170 })).toEqual({ day: 2, minutes: 1170 });
  });

  it('put six on its own day', () => {
    expect(dayAndHourOf({ kind: 'at', daysAhead: 2, minutes: 360 })).toEqual({ day: 2, minutes: 360 });
  });

  it('put a night hour on the day before', () => {
    expect(dayAndHourOf({ kind: 'at', daysAhead: 3, minutes: 90 })).toEqual({ day: 2, minutes: 90 });
  });
});

describe('the later moment', () => {
  it('is none for now', () => {
    expect(laterOf({ kind: 'now' })).toBeUndefined();
  });

  it('is none without a moment', () => {
    expect(laterOf(undefined)).toBeUndefined();
  });

  it('is the days ahead and the hour', () => {
    expect(laterOf({ kind: 'at', daysAhead: 1, minutes: 750 })).toEqual({ daysAhead: 1, minutes: 750 });
  });
});
