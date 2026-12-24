import type { Observable } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Area } from '../../../domain/coverage';
import { isUnread, type Opening, openPlace, type PlaceSheet, type SheetPlace } from './open-place';

const CITY: Area = { west: 2.22, south: 48.81, east: 2.47, north: 48.91 };

const FLORE: SheetPlace = { id: 'flore', name: 'Café de Flore', coordinates: { longitude: 2.33, latitude: 48.85 } };

const FLORE_IN_FULL: SheetPlace = { ...FLORE, phone: '+33 1 99 00 00 01' };

const VERSAILLES: SheetPlace = {
  id: 'versailles',
  name: 'Château de Versailles',
  coordinates: { longitude: 2.12, latitude: 48.8 }
};

const POINT = { longitude: 2.3, latitude: 48.8 };

const OPENINGS: Readonly<Record<string, Opening>> = {
  f: { id: 'flore', from: 'link', at: POINT },
  v: { id: 'versailles', from: 'link' },
  u: { id: 'unknown', from: 'link', at: POINT },
  n: { id: 'unknown', from: 'link' },
  s: { id: 'unknown', from: 'search' },
  k: { id: 'flore', from: 'map', known: FLORE }
};

const SHEETS: Readonly<Record<string, PlaceSheet>> = {
  c: { status: 'closed' },
  f: { status: 'open', place: FLORE_IN_FULL, from: 'link' },
  d: { status: 'open', place: FLORE, from: 'link', unread: true },
  v: { status: 'open', place: VERSAILLES, from: 'link', outOfArea: true, unread: true },
  m: { status: 'missing', at: POINT },
  u: { status: 'unread', at: POINT },
  n: { status: 'unread' },
  k: { status: 'open', place: FLORE, from: 'map', unread: true }
};

type Loads = {
  readonly places: string[];
  readonly listed: string;
};

const expectSheets = ({ places, listed }: Loads, opened: string, expected: string): void =>
  new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ cold, expectObservable }) => {
    const sheet$: Observable<PlaceSheet> = openPlace({
      loadPlaces: () => cold(places.shift() ?? '#', { p: [FLORE_IN_FULL] }),
      loadListed: () => cold(listed, { l: [FLORE, VERSAILLES] }),
      areas: [CITY]
    })({ opened: cold(opened, OPENINGS), closed: cold('') });
    expectObservable(sheet$).toBe(expected, SHEETS);
  });

describe('the sheet of a place whose details cannot be loaded', () => {
  it('opens with what the list of the places holds, and says so', () => {
    expectSheets({ places: ['#'], listed: 'l' }, '-f', 'cd');
  });

  it('says so out of the cities covered too', () => {
    expectSheets({ places: ['#'], listed: 'l' }, '-v', 'cv');
  });

  it('is said missing when the list of the places does not hold it', () => {
    expectSheets({ places: ['#'], listed: 'l' }, '-u', 'cm');
  });

  it('opens in full once the details are asked again, when the place is opened again', () => {
    expectSheets({ places: ['#', 'p'], listed: 'l' }, '-ff', 'cdf');
  });
});

describe('the sheet of a place while no place can be loaded', () => {
  it('tells that the place of a link could not be read, at the point of the link', () => {
    expectSheets({ places: ['#'], listed: '#' }, '-f', 'cu');
  });

  it('tells it without a point when the link has none', () => {
    expectSheets({ places: ['#'], listed: '#' }, '-n', 'cn');
  });

  it('stays closed for a place chosen in the app', () => {
    expectSheets({ places: ['#'], listed: '#' }, '-s', 'cc');
  });

  it('opens with what is known of a place kept on the device', () => {
    expectSheets({ places: ['#'], listed: '#' }, '-k', 'ck');
  });
});

describe('a sheet whose details could not be read', () => {
  it('is an open sheet that says so', () => {
    expect(isUnread({ status: 'open', place: FLORE, from: 'link', unread: true })).toBe(true);
  });

  it('is not an open sheet read in full', () => {
    expect(isUnread({ status: 'open', place: FLORE, from: 'link' })).toBe(false);
  });

  it('is not the sheet of a place that could not be read at all', () => {
    expect(isUnread({ status: 'unread' })).toBe(false);
  });
});
