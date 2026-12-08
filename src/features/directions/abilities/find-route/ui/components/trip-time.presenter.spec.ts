import { describe, expect, it } from 'vitest';
import { chosenTime, timeLabelOf, wallTextOf } from './trip-time.presenter';

const instantOf = (wall: string, timeZone: string): Date | undefined => chosenTime('leave', wall, timeZone)?.at;

type TimeWords = Parameters<typeof timeLabelOf>[2];

const PARIS = 'Europe/Paris';
const NOW = new Date('2026-12-08T09:00:00Z');
const CLOCK = { now: NOW, locale: 'fr', timeZone: PARIS };

const WORDS: TimeWords = {
  leaveNow: () => 'Partir maintenance',
  leaveOn: (day, time) => `Départ ${day} à ${time}`,
  arriveOn: (day, time) => `Arrivée ${day} à ${time}`,
  today: () => 'aujourd’hui',
  tomorrow: () => 'demain'
};

describe('the label of the time of a trip', () => {
  it('says the trip leaves now', () => {
    expect(timeLabelOf(undefined, CLOCK, WORDS)).toBe('Partir maintenance');
  });

  it('says the trip leaves today at a time of Paris', () => {
    expect(timeLabelOf({ kind: 'leave', at: new Date('2026-12-08T17:30:00Z') }, CLOCK, WORDS)).toBe(
      'Départ aujourd’hui à 18:30'
    );
  });

  it('says the trip arrives tomorrow', () => {
    expect(timeLabelOf({ kind: 'arrive', at: new Date('2026-12-09T07:05:00Z') }, CLOCK, WORDS)).toBe('Arrivée demain à 08:05');
  });

  it('counts the days in Paris, not in the time of the world', () => {
    expect(timeLabelOf({ kind: 'leave', at: new Date('2026-12-08T23:30:00Z') }, CLOCK, WORDS)).toBe('Départ demain à 00:30');
  });

  it('names another day by its weekday and its date', () => {
    expect(timeLabelOf({ kind: 'leave', at: new Date('2026-12-11T17:30:00Z') }, CLOCK, WORDS)).toBe(
      'Départ ven. 11 déc. à 18:30'
    );
  });

  it('names the day before by its date', () => {
    expect(timeLabelOf({ kind: 'leave', at: new Date('2026-12-07T17:30:00Z') }, CLOCK, WORDS)).toBe(
      'Départ lun. 7 déc. à 18:30'
    );
  });

  it('names the date in the language of the visitor', () => {
    expect(timeLabelOf({ kind: 'leave', at: new Date('2026-12-11T17:30:00Z') }, { ...CLOCK, locale: 'en' }, WORDS)).toBe(
      'Départ Fri, Dec 11 à 06:30 PM'
    );
  });
});

describe('the date and time shown in the field', () => {
  it('reads an instant on the clocks of Paris', () => {
    expect(wallTextOf(new Date('2026-12-08T23:05:00Z'), PARIS)).toBe('2026-12-09T00:05');
  });

  it('reads the afternoon on a clock of 24 hours', () => {
    expect(wallTextOf(new Date('2026-07-08T15:05:00Z'), PARIS)).toBe('2026-07-08T17:05');
  });
});

describe('the instant of a date and time typed', () => {
  it('reads a time of Paris in winter', () => {
    expect(instantOf('2026-12-08T18:30', PARIS)).toEqual(new Date('2026-12-08T17:30:00Z'));
  });

  it('reads a time of Paris in summer', () => {
    expect(instantOf('2026-07-08T18:30', PARIS)).toEqual(new Date('2026-07-08T16:30:00Z'));
  });

  it('reads a time just before the clocks go forward', () => {
    expect(instantOf('2026-03-29T01:30', PARIS)).toEqual(new Date('2026-03-29T00:30:00Z'));
  });

  it('reads nothing from a date of another shape', () => {
    expect(instantOf('2026-12-08 18:30', PARIS)).toBeUndefined();
  });

  it('reads nothing from more than a date and time', () => {
    expect(instantOf('x2026-12-08T18:30', PARIS)).toBeUndefined();
  });

  it('reads nothing after a date and time', () => {
    expect(instantOf('2026-12-08T18:30x', PARIS)).toBeUndefined();
  });

  it('reads nothing from a time with seconds', () => {
    expect(instantOf('2026-12-08T18:30:15', PARIS)).toBeUndefined();
  });

  it('reads nothing from a date that does not exist', () => {
    expect(instantOf('2026-13-08T18:30', PARIS)).toBeUndefined();
  });
});

describe('the time chosen in the menu', () => {
  it('leaves now', () => {
    expect(chosenTime('now', '2026-12-08T18:30', PARIS)).toBeUndefined();
  });

  it('leaves at the time typed', () => {
    expect(chosenTime('leave', '2026-12-08T18:30', PARIS)).toEqual({ kind: 'leave', at: new Date('2026-12-08T17:30:00Z') });
  });

  it('arrives at the time typed', () => {
    expect(chosenTime('arrive', '2026-12-08T18:30', PARIS)).toEqual({
      kind: 'arrive',
      at: new Date('2026-12-08T17:30:00Z')
    });
  });

  it('leaves now without a time typed', () => {
    expect(chosenTime('leave', '', PARIS)).toBeUndefined();
  });
});
