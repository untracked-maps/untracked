import { EMPTY, fromEvent, map, merge, type Observable, of, switchMap, take } from 'rxjs';
import type { MapMove } from '../../domain/visitor-stops';
import { viewOf } from './camera.presenter';

type MoveStart = {
  readonly originalEvent?: unknown;
  readonly byVisitor?: unknown;
  readonly takesOver?: unknown;
};

type MoveListener = (event: MoveStart) => void;

type MovingMap = {
  readonly on: (type: string, listener: MoveListener) => unknown;
  readonly off: (type: string, listener: MoveListener) => unknown;
  readonly getCenter: () => { readonly wrap: () => { readonly lng: number; readonly lat: number } };
  readonly getZoom: () => number;
  readonly getBounds: () => {
    readonly getWest: () => number;
    readonly getSouth: () => number;
    readonly getEast: () => number;
    readonly getNorth: () => number;
  };
};

const BY_VISITOR = { byVisitor: true } as const;

const isByVisitor = ({ originalEvent, byVisitor }: MoveStart): boolean => originalEvent !== undefined || byVisitor === true;

const moveOf = (on: MovingMap, byVisitor: boolean): MapMove => {
  const bounds = on.getBounds();
  return {
    ...viewOf(on.getCenter().wrap(), on.getZoom()),
    bounds: { west: bounds.getWest(), south: bounds.getSouth(), east: bounds.getEast(), north: bounds.getNorth() },
    byVisitor
  };
};

const movesOf = (on: MovingMap): Observable<MapMove> =>
  fromEvent<MoveStart>(on, 'movestart').pipe(
    switchMap((start) =>
      merge(
        start.takesOver === true ? of(moveOf(on, false)) : EMPTY,
        fromEvent(on, 'moveend').pipe(
          take(1),
          map(() => moveOf(on, isByVisitor(start)))
        )
      )
    )
  );

export { BY_VISITOR, movesOf };
