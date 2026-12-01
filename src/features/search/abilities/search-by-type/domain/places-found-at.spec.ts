import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../../domain/place';
import { placesFoundAt, placesShownOf } from './places-found';
import type { KindSearch } from './search-by-type';

const bakeryAt = (id: string, longitude: number): Place => ({
  id,
  name: id,
  kind: 'bakery',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude, latitude: 48.85 },
  fame: 0
});

const NEAR = bakeryAt('near', 2.351);

const FAR = bakeryAt('far', 2.36);

const FOUND: KindSearch = { status: 'found', category: 'bakeries', places: [NEAR, FAR], framed: true };

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

describe('where the places found stand', () => {
  it('is told for the places found at the choice of a category', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(
        placesFoundAt(cold('csf', { c: { status: 'closed' }, s: { status: 'searching', category: 'bakeries' }, f: FOUND }))
      ).toBe('--p', { p: [NEAR.coordinates, FAR.coordinates] });
    });
  });

  it('is told for every place of a category, beyond six', () => {
    const seven = Array.from({ length: 7 }, (_, rank) => bakeryAt(`bakery-${rank}`, 2.35 + rank / 1000));
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(placesFoundAt(cold('f', { f: { ...FOUND, places: seven } }))).toBe('p', {
        p: seven.map(({ coordinates }) => coordinates)
      });
    });
  });

  it('is not told for the places listed again after a move', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(placesFoundAt(cold('a', { a: { ...FOUND, framed: false } }))).toBe('-');
    });
  });

  it('is not told for a list that a filter leaves empty', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(placesFoundAt(cold('a', { a: { ...FOUND, places: [] } }))).toBe('-');
    });
  });
});

describe('the places shown by a list', () => {
  it('are its places when it has no filter', () => {
    expect(placesShownOf({ status: 'found', category: 'metro', places: [NEAR], framed: true })).toEqual([NEAR]);
  });

  it('are its places, then those set apart', () => {
    expect(
      placesShownOf({
        status: 'found',
        category: 'bakeries',
        places: [NEAR],
        framed: true,
        filters: { when: undefined, active: [], apartShown: true, offered: [], matching: 1, apart: [FAR], apartCount: 1 }
      })
    ).toEqual([NEAR, FAR]);
  });
});
