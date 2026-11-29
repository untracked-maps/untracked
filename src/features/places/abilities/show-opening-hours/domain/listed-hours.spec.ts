import { lastValueFrom, NEVER, type Observable, of, throwError, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type ListedHours, type ListedStatuses, openingsOf, showListedHours } from './listed-hours';
import { readOpeningHours, type Where } from './opening-hours';
import type { HoursReader } from './show-opening-hours';

const START = Date.parse('2026-11-24T10:00:00Z');

const WHERE: Where = { coordinates: { longitude: 2.35, latitude: 48.85 }, timeZone: 'Europe/Paris' };

const reader: HoursReader = {
  readOpeningHours: (value, where) => (value === 'unreadable' ? undefined : readOpeningHours(value, where)),
  statusAt: () => ({ state: 'open' }),
  statusLater: () => ({ state: 'closed' }),
  weekAt: () => []
};

const listedNow: ListedHours = {
  places: [
    { id: 'shop', openingHours: 'Mo-Sa 07:00-20:00', where: WHERE },
    { id: 'baker', where: WHERE },
    { id: 'garage', openingHours: 'unreadable', where: WHERE }
  ]
};

const statusesOf = (listed: ListedHours, loaded: Observable<HoursReader> = of(reader)): Promise<readonly ListedStatuses[]> =>
  lastValueFrom(showListedHours({ loadHoursReader: () => loaded })({ listed: of(listed), time: of(START) }).pipe(toArray()));

describe('the opening status of the places listed', () => {
  it('tells the state of each place whose hours can be read', async () => {
    expect(await statusesOf(listedNow)).toEqual([new Map([['shop', { state: 'open' }]])]);
  });

  it('tells the state at the moment chosen', async () => {
    expect(await statusesOf({ ...listedNow, later: { daysAhead: 1, minutes: 1200 } })).toEqual([
      new Map([['shop', { state: 'closed' }]])
    ]);
  });

  it('tells nothing when the library cannot be loaded', async () => {
    expect(
      await statusesOf(
        listedNow,
        throwError(() => new Error('offline'))
      )
    ).toEqual([new Map()]);
  });

  it('loads nothing for an empty list', async () => {
    expect(
      await statusesOf(
        { places: [] },
        throwError(() => new Error('not asked'))
      )
    ).toEqual([new Map()]);
  });
});

describe('the opening status of an empty list', () => {
  it('is told at once, without waiting for the library', () => {
    const told: ListedStatuses[] = [];
    showListedHours({ loadHoursReader: () => NEVER })({ listed: of({ places: [] }), time: of(START) }).subscribe((statuses) => {
      told.push(statuses);
    });
    expect(told).toEqual([new Map()]);
  });
});

describe('the openings of the places listed', () => {
  it('say whether each place is open, closed or unknown', () => {
    expect(
      openingsOf(
        new Map([
          ['shop', { state: 'open' }],
          ['bar', { state: 'closed' }],
          ['garage', { state: 'uncertain' }]
        ])
      )
    ).toEqual(
      new Map([
        ['shop', 'open'],
        ['bar', 'closed'],
        ['garage', 'unknown']
      ])
    );
  });
});
