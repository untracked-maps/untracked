import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { type MapMove, stopsByVisitor } from './visitor-stops';

const BY_VISITOR: MapMove = {
  center: { longitude: 2.35, latitude: 48.86 },
  zoom: 15,
  bounds: { west: 2.34, south: 48.85, east: 2.36, north: 48.87 },
  byVisitor: true
};

const BY_THE_APP: MapMove = { ...BY_VISITOR, byVisitor: false };

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

describe('stops by the visitor', () => {
  it('come 350 ms after the visitor stops moving the map', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(stopsByVisitor(cold('v', { v: BY_VISITOR }))).toBe('350ms v', { v: BY_VISITOR });
    });
  });

  it('wait for the map to rest 350 ms between two moves', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(stopsByVisitor(cold('v 349ms v', { v: BY_VISITOR }))).toBe('700ms v', { v: BY_VISITOR });
    });
  });

  it('leave out the moves the app makes', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(stopsByVisitor(cold('a', { a: BY_THE_APP }))).toBe('');
    });
  });

  it('leave out a move of the visitor that the app follows at once', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(stopsByVisitor(cold('v 99ms a', { v: BY_VISITOR, a: BY_THE_APP }))).toBe('');
    });
  });
});
