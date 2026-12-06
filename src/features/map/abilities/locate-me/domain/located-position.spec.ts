import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { LocateMeStatus } from './locate-me';
import { locatedPosition } from './located-position';

const NOTRE_DAME = { longitude: 2.3499, latitude: 48.853 };
const LOCATING: LocateMeStatus = { kind: 'locating' };
const LOCATED: LocateMeStatus = { kind: 'located', move: 'flight', turn: 'kept', view: { center: NOTRE_DAME, zoom: 16 } };
const OPENED: LocateMeStatus = { kind: 'following', move: 'jump', turn: 'kept', view: { center: NOTRE_DAME, zoom: 15.5 } };
const DENIED: LocateMeStatus = { kind: 'permission-denied' };

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

describe('located position', () => {
  it('is unknown until the visitor is located', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(locatedPosition(hot('-l', { l: LOCATING }))).toBe('u', { u: undefined });
    });
  });

  it('is the centre of the view the visitor was located in', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(locatedPosition(hot('-l-p', { l: LOCATING, p: LOCATED }))).toBe('u--p', {
        u: undefined,
        p: NOTRE_DAME
      });
    });
  });

  it('stays the last known one when a later request fails', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(locatedPosition(hot('-p-d', { p: LOCATED, d: DENIED }))).toBe('up', {
        u: undefined,
        p: NOTRE_DAME
      });
    });
  });

  it('is the centre of the view the map opened on', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(locatedPosition(hot('-o', { o: OPENED }))).toBe('uo', { u: undefined, o: NOTRE_DAME });
    });
  });
});
