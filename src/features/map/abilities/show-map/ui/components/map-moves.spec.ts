import { Subject, type Subscription } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { MapMove } from '../../domain/visitor-stops';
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
});
