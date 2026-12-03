import { describe, expect, it } from 'vitest';
import { dayAndHourOf, laterOf, type WallClock, whenOf } from './moments';
import { whenTyped } from './typed-moment';

const WEDNESDAY_AFTERNOON: WallClock = { weekday: 3, minutes: 900 };

const WEDNESDAY_LATE: WallClock = { weekday: 3, minutes: 1410 };

describe('the moment typed', () => {
  it('is now when only « ouvert » is typed', () => {
    expect(whenTyped({}, WEDNESDAY_AFTERNOON)).toEqual({ kind: 'now' });
  });

  it('is a whole day when a day comes without an hour', () => {
    expect(whenTyped({ ahead: 1 }, WEDNESDAY_AFTERNOON)).toEqual({ kind: 'day', daysAhead: 1 });
  });

  it('is the next day of that name', () => {
    expect(whenTyped({ weekday: 0 }, WEDNESDAY_AFTERNOON)).toEqual({ kind: 'day', daysAhead: 4 });
  });

  it('is today for the name of today', () => {
    expect(whenTyped({ weekday: 3 }, WEDNESDAY_AFTERNOON)).toEqual({ kind: 'day', daysAhead: 0 });
  });
});

describe('the hour typed without a day', () => {
  it('is today at an hour still to come', () => {
    expect(whenTyped({ minutes: 900 }, WEDNESDAY_AFTERNOON)).toEqual({ kind: 'at', daysAhead: 0, minutes: 900 });
  });

  it('is now for an hour passed by less than three hours', () => {
    expect(whenTyped({ minutes: 721 }, WEDNESDAY_AFTERNOON)).toEqual({ kind: 'now' });
  });

  it('is tomorrow for an hour passed by three hours', () => {
    expect(whenTyped({ minutes: 720 }, WEDNESDAY_AFTERNOON)).toEqual({ kind: 'at', daysAhead: 1, minutes: 720 });
  });

  it('is now for the evening once it has begun', () => {
    expect(whenTyped({ minutes: 1200, evening: true }, WEDNESDAY_LATE)).toEqual({ kind: 'now' });
  });
});

describe('the hour typed with a day', () => {
  it('is that day at that hour', () => {
    expect(whenTyped({ ahead: 2, minutes: 1260 }, WEDNESDAY_AFTERNOON)).toEqual({
      kind: 'at',
      daysAhead: 2,
      minutes: 1260
    });
  });

  it('is the night after that day for an hour of the night', () => {
    expect(whenTyped({ weekday: 6, minutes: 360 - 1 }, WEDNESDAY_AFTERNOON)).toEqual({
      kind: 'at',
      daysAhead: 4,
      minutes: 359
    });
  });

  it('counts an hour from six as the day typed, not the night before', () => {
    expect(whenTyped({ weekday: 6, minutes: 360 }, WEDNESDAY_AFTERNOON)).toEqual({ kind: 'at', daysAhead: 3, minutes: 360 });
  });

  it('is now for today at an hour passed', () => {
    expect(whenTyped({ ahead: 0, minutes: 899 }, WEDNESDAY_AFTERNOON)).toEqual({ kind: 'now' });
  });

  it('is today at the hour of now', () => {
    expect(whenTyped({ ahead: 0, minutes: 900 }, WEDNESDAY_AFTERNOON)).toEqual({ kind: 'at', daysAhead: 0, minutes: 900 });
  });
});

describe('a whole day', () => {
  it('is chosen without an hour', () => {
    expect(whenOf({ day: 2 }, WEDNESDAY_AFTERNOON)).toEqual({ kind: 'day', daysAhead: 2 });
  });

  it('is shown as that day without an hour', () => {
    expect(dayAndHourOf({ kind: 'day', daysAhead: 2 })).toEqual({ day: 2 });
  });

  it('is asked to the opening hours without an hour', () => {
    expect(laterOf({ kind: 'day', daysAhead: 2 })).toEqual({ daysAhead: 2 });
  });
});
