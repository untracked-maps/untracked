import { describe, expect, it } from 'vitest';
import { hoursPlaceOf, type Zone } from './hours-place';

const AT = { longitude: 2.35, latitude: 48.86 };

const PARIS: Zone = { region: 'IDF', timeZone: 'Europe/Paris' };

describe('place whose hours are shown', () => {
  it('reads the hours of the open place where it stands, in the time zone of the map', () => {
    expect(
      hoursPlaceOf(PARIS)({
        id: 'bakery',
        kind: 'bakery',
        tags: Object.fromEntries([['opening_hours', 'Mo-Sa 07:00-20:00']]),
        address: { addressCountry: 'FR' },
        coordinates: AT
      })
    ).toStrictEqual({
      id: 'bakery',
      kind: 'bakery',
      openingHours: 'Mo-Sa 07:00-20:00',
      where: { coordinates: AT, timeZone: 'Europe/Paris', country: { code: 'FR', region: 'IDF' } }
    });
  });

  it('knows no country for a place without an address', () => {
    expect(hoursPlaceOf(PARIS)({ id: 'bench', coordinates: AT })).toStrictEqual({
      id: 'bench',
      where: { coordinates: AT, timeZone: 'Europe/Paris' }
    });
  });

  it('has no hours to read for a place without opening hours', () => {
    expect(hoursPlaceOf(PARIS)({ id: 'cafe', kind: 'cafe', tags: { name: 'Café' }, coordinates: AT })).toStrictEqual({
      id: 'cafe',
      kind: 'cafe',
      where: { coordinates: AT, timeZone: 'Europe/Paris' }
    });
  });

  it('is none while no place is open', () => {
    expect(hoursPlaceOf(PARIS)(undefined)).toBeUndefined();
  });
});
