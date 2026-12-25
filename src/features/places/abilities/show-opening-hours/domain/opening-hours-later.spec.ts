import { describe, expect, it } from 'vitest';
import { type OpeningStatus, readOpeningHours, statusLater, type Where } from './opening-hours';

const PARIS: Where = {
  timeZone: 'Europe/Paris',
  country: { code: 'FR', region: 'Île-de-France' },
  coordinates: { latitude: 48.8606, longitude: 2.3376 }
};

const DENVER: Where = {
  timeZone: 'America/Denver',
  country: { code: 'US', region: 'Colorado' },
  coordinates: { latitude: 39.7392, longitude: -104.9903 }
};

const MONDAY_MORNING_IN_PARIS = Date.parse('2026-11-30T07:00:00Z');

const FRIDAY_MORNING_IN_PARIS = Date.parse('2026-12-04T07:00:00Z');

const MONDAY_MORNING_IN_DENVER = Date.parse('2026-11-30T15:00:00Z');

type Asked = {
  readonly value: string;
  readonly time: number;
  readonly daysAhead: number;
  readonly minutes: number;
  readonly where?: Where;
};

const later = ({ value, time, daysAhead, minutes, where = PARIS }: Asked): OpeningStatus | undefined => {
  const hours = readOpeningHours(value, where);
  return hours === undefined ? undefined : statusLater(hours, time, { daysAhead, minutes });
};

describe('the opening status at a later moment', () => {
  it('is open at ten o’clock when the place opens at nine', () => {
    expect(later({ value: 'Mo-Fr 09:00-19:00', time: MONDAY_MORNING_IN_PARIS, daysAhead: 0, minutes: 600 })).toEqual({
      state: 'open',
      closes: { day: 'today', at: { hour: 19, minute: 0 } }
    });
  });

  it('says when a place closed in the evening opens the next morning', () => {
    expect(later({ value: 'Mo-Fr 09:00-19:00', time: MONDAY_MORNING_IN_PARIS, daysAhead: 0, minutes: 1200 })).toEqual({
      state: 'closed',
      opens: { day: 'tomorrow', at: { hour: 9, minute: 0 } }
    });
  });

  it('does not say an opening more than twenty hours away', () => {
    expect(later({ value: 'Mo-Fr 09:00-19:00', time: FRIDAY_MORNING_IN_PARIS, daysAhead: 0, minutes: 1200 })).toEqual({
      state: 'closed'
    });
  });

  it('counts the days ahead', () => {
    expect(
      later({ value: 'Mo 09:00-12:00; Tu 09:00-19:00', time: MONDAY_MORNING_IN_PARIS, daysAhead: 1, minutes: 840 })
    ).toEqual({
      state: 'open',
      closes: { day: 'today', at: { hour: 19, minute: 0 } }
    });
  });

  it('names the day a night ends on, when the moment is not today', () => {
    expect(later({ value: 'Mo-Su 18:00-02:00', time: MONDAY_MORNING_IN_PARIS, daysAhead: 5, minutes: 1200 })).toEqual({
      state: 'open',
      closes: { day: 'weekday', weekday: 'sunday', at: { hour: 2, minute: 0 } }
    });
  });

  it('says a night ends tonight when the moment is today', () => {
    expect(later({ value: 'Mo-Su 18:00-02:00', time: MONDAY_MORNING_IN_PARIS, daysAhead: 0, minutes: 1200 })).toEqual({
      state: 'open',
      closes: { day: 'tonight', at: { hour: 2, minute: 0 } }
    });
  });

  it('names the day a place opens on, when the moment is not today', () => {
    expect(later({ value: 'Mo-Fr 09:00-19:00', time: MONDAY_MORNING_IN_PARIS, daysAhead: 1, minutes: 1200 })).toEqual({
      state: 'closed',
      opens: { day: 'weekday', weekday: 'wednesday', at: { hour: 9, minute: 0 } }
    });
  });

  it('is uncertain when the hours are unknown then', () => {
    expect(later({ value: 'Mo-Fr unknown', time: MONDAY_MORNING_IN_PARIS, daysAhead: 0, minutes: 600 })).toEqual({
      state: 'uncertain'
    });
  });

  it('reads the moment on the clocks of the place', () => {
    expect(
      later({ value: 'Mo-Fr 09:00-10:00', time: MONDAY_MORNING_IN_DENVER, daysAhead: 0, minutes: 570, where: DENVER })
    ).toEqual({
      state: 'open',
      closes: { day: 'today', at: { hour: 10, minute: 0 } }
    });
  });
});

const WEDNESDAY_AFTERNOON_IN_PARIS = Date.parse('2026-11-25T14:00:00Z');

const during = (value: string, daysAhead: number): OpeningStatus | undefined => {
  const hours = readOpeningHours(value, PARIS);
  return hours === undefined ? undefined : statusLater(hours, WEDNESDAY_AFTERNOON_IN_PARIS, { daysAhead });
};

describe('the opening status during a day', () => {
  it('is open from the first opening of that day', () => {
    expect(during('Su 08:00-13:00', 4)).toEqual({ state: 'open', closes: { day: 'today', at: { hour: 13, minute: 0 } } });
  });

  it('is open from now when today is open now', () => {
    expect(during('Mo-Su 08:00-20:00', 0)).toEqual({
      state: 'open',
      closes: { day: 'today', at: { hour: 20, minute: 0 } }
    });
  });

  it('is open later today', () => {
    expect(during('Mo-Su 18:00-23:00', 0)).toEqual({
      state: 'open',
      closes: { day: 'today', at: { hour: 23, minute: 0 } }
    });
  });

  it('names the day a night ends on, when the day is not today', () => {
    expect(during('Su 18:00-02:00', 4)).toEqual({
      state: 'open',
      closes: { day: 'weekday', weekday: 'monday', at: { hour: 2, minute: 0 } }
    });
  });

  it('is closed for the rest of today', () => {
    expect(during('Mo-Su 08:00-13:00', 0)).toEqual({ state: 'closed' });
  });

  it('is closed on a day without opening', () => {
    expect(during('Mo-Sa 08:00-20:00', 4)).toEqual({ state: 'closed' });
  });

  it('is uncertain on a day marked unknown', () => {
    expect(during('Su 08:00-13:00 unknown', 4)).toEqual({ state: 'uncertain' });
  });

  it('is open on a day partly unknown, from its known opening', () => {
    expect(during('Su 08:00-10:00 unknown, Su 14:00-18:00', 4)).toEqual({
      state: 'open',
      closes: { day: 'today', at: { hour: 18, minute: 0 } }
    });
  });
});
