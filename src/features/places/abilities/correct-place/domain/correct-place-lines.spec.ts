import { describe, expect, it } from 'vitest';
import { changesOf, countOf, linesOf } from './correct-place';

describe('the lines of a place', () => {
  it('hold its name, street address, website, phone, opening hours, terrace and wheelchair access', () => {
    expect(
      linesOf({
        id: 'cafe',
        name: 'Café des Lilas',
        address: { houseNumber: '12', street: 'rue des Lilas' },
        website: 'https://cafedeslilas.fr',
        phone: '+33 1 45 51 00 00',
        tags: Object.fromEntries([
          ['outdoor_seating', 'yes'],
          ['wheelchair', 'limited'],
          ['opening_hours', 'Mo-Sa 07:00-20:00']
        ])
      })
    ).toStrictEqual({
      name: 'Café des Lilas',
      address: { houseNumber: '12', street: 'rue des Lilas' },
      website: 'https://cafedeslilas.fr',
      phone: '+33 1 45 51 00 00',
      openingHours: 'Mo-Sa 07:00-20:00',
      terrace: 'yes',
      wheelchair: 'limited'
    });
  });

  it('hold only its name when nothing else is known', () => {
    expect(
      linesOf({ id: 'cafe', name: 'Café des Lilas', address: { houseNumber: '12' }, tags: { wheelchair: 'maybe' } })
    ).toStrictEqual({
      name: 'Café des Lilas'
    });
  });

  it('hold a street address without a number', () => {
    expect(linesOf({ id: 'cafe', name: 'Café', address: { street: 'rue des Lilas' } }).address).toStrictEqual({
      street: 'rue des Lilas'
    });
  });
});

describe('the changes of a place', () => {
  const before = linesOf({ id: 'cafe', name: 'Café', address: { street: 'rue des Lilas' }, phone: '+33 1 45 51 00 00' });

  it('leave out a line no longer given', () => {
    expect(changesOf(before, { name: 'Café' })).toStrictEqual({});
  });

  it('hold what differs', () => {
    expect(
      changesOf(before, {
        name: 'Café du Canal',
        address: { houseNumber: '12', street: 'rue des Lilas' },
        website: 'https://cafe.fr',
        phone: '+33 1 45 51 00 01',
        openingHours: 'Mo-Fr 09:00-19:00',
        terrace: 'no',
        wheelchair: 'yes'
      })
    ).toStrictEqual({
      name: 'Café du Canal',
      address: { houseNumber: '12', street: 'rue des Lilas' },
      website: 'https://cafe.fr',
      phone: '+33 1 45 51 00 01',
      openingHours: 'Mo-Fr 09:00-19:00',
      terrace: 'no',
      wheelchair: 'yes'
    });
  });

  it('leave out what is the same or not given', () => {
    expect(changesOf(before, { name: 'Café', address: { street: 'rue des Lilas' }, phone: '+33 1 45 51 00 00' })).toStrictEqual(
      {}
    );
  });

  it.each([
    { changes: {}, count: 0 },
    { changes: { name: 'Café du Canal' }, count: 1 },
    { changes: { address: { street: 'rue' }, terrace: 'no' as const, wheelchair: 'no' as const }, count: 3 }
  ])('count $count corrections', ({ changes, count }) => {
    expect(countOf(changes)).toBe(count);
  });
});
