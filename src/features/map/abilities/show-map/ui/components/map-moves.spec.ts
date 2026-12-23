import { map, Subject, type Subscription } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { type MapMove, stopsByVisitor } from '../../domain/visitor-stops';
import { BY_VISITOR, movesOf } from './map-moves';

type Fired = { readonly type: string; readonly event: object };

type MovingMap = Parameters<typeof movesOf>[0];

type Centre = ReturnType<MovingMap['getCenter']>;

type Bounds = ReturnType<MovingMap['getBounds']>;

const CENTRE: Centre = { wrap: () => ({ lng: 2.35, lat: 48.85 }) };

const BOUNDS: Bounds = { getWest: () => 2.3, getSouth: () => 48.8, getEast: () => 2.4, getNorth: () => 48.9 };

const fakeMap = (fired: Subject<Fired>): MovingMap => {
  const listening = new Map<(event: object) => void, Subscription>();
  return {
    on: (type: string, listener: (event: object) => void): void => {
      listening.set(
        listener,
        fired.subscribe((told) => (told.type === type ? listener(told.event) : undefined))
      );
    },
    off: (_type: string, listener: (event: object) => void): void => listening.get(listener)?.unsubscribe(),
    getCenter: (): Centre => CENTRE,
    getZoom: (): number => 14,
    getBounds: (): Bounds => BOUNDS
  };
};

const movesAfter = (start: object): readonly MapMove[] => {
  const fired = new Subject<Fired>();
  const moves: MapMove[] = [];
  movesOf(fakeMap(fired)).subscribe((move) => {
    moves.push(move);
  });
  fired.next({ type: 'movestart', event: start });
  fired.next({ type: 'moveend', event: {} });
  fired.next({ type: 'moveend', event: {} });
  return moves;
};

const GESTURE: Fired = { type: 'movestart', event: BY_VISITOR };

const LOCATING_FLIGHT: Fired = { type: 'movestart', event: { takesOver: true } };

const GLIDE_OF_THE_APP: Fired = { type: 'movestart', event: { takesOver: 'no' } };

const END: Fired = { type: 'moveend', event: {} };

const FIRED = { g: GESTURE, f: LOCATING_FLIGHT, a: GLIDE_OF_THE_APP, e: END };

const expectStops = (marbles: string, stops: string): void => {
  new TestScheduler((actual, expected) => expect(actual).toEqual(expected)).run(({ cold, expectObservable }) => {
    const fired = new Subject<Fired>();
    const stops$ = stopsByVisitor(movesOf(fakeMap(fired))).pipe(map(() => 's'));
    expectObservable(stops$).toBe(stops);
    cold(marbles, FIRED).subscribe((event) => fired.next(event));
  });
};

describe('moves of the map', () => {
  it('are told once the map has moved, with its view and bounds', () => {
    expect(movesAfter({})).toEqual([
      {
        center: { longitude: 2.35, latitude: 48.85 },
        zoom: 14,
        bounds: { west: 2.3, south: 48.8, east: 2.4, north: 48.9 },
        byVisitor: false
      }
    ]);
  });

  it('are the visitor’s when they start with the event of a gesture or a key', () => {
    expect(movesAfter({ originalEvent: { type: 'mousedown' } }).map(({ byVisitor }) => byVisitor)).toEqual([true]);
  });

  it('are the visitor’s when they carry the mark of the zoom buttons', () => {
    expect(movesAfter(BY_VISITOR).map(({ byVisitor }) => byVisitor)).toEqual([true]);
  });

  it('are not the visitor’s when they carry another mark', () => {
    expect(movesAfter({ byVisitor: 'yes' }).map(({ byVisitor }) => byVisitor)).toEqual([false]);
  });

  it('are no stop of the visitor once the flight to them takes over', () => {
    expectStops('g 99ms (ef) 896ms e', '');
  });

  it('stay a stop of the visitor when the app follows them in the middle of their gesture', () => {
    expectStops('g 99ms (ea) 496ms e', '450ms s');
  });
});
