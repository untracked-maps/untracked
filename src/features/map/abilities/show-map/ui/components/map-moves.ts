import type { Map as MapLibreMap } from 'maplibre-gl';
import { fromEvent, map, type Observable, switchMap, take } from 'rxjs';
import type { MapMove } from '../../domain/visitor-stops';
import { viewOf } from './camera.presenter';

type MoveStart = {
  readonly originalEvent?: unknown;
  readonly byVisitor?: unknown;
};

const BY_VISITOR = { byVisitor: true } as const;

const isByVisitor = ({ originalEvent, byVisitor }: MoveStart): boolean => originalEvent !== undefined || byVisitor === true;

const moveOf = (on: MapLibreMap, byVisitor: boolean): MapMove => {
  const bounds = on.getBounds();
  return {
    ...viewOf(on.getCenter().wrap(), on.getZoom()),
    bounds: { west: bounds.getWest(), south: bounds.getSouth(), east: bounds.getEast(), north: bounds.getNorth() },
    byVisitor
  };
};

const movesOf = (on: MapLibreMap): Observable<MapMove> =>
  fromEvent<MoveStart>(on, 'movestart').pipe(
    switchMap((start) =>
      fromEvent(on, 'moveend').pipe(
        take(1),
        map(() => moveOf(on, isByVisitor(start)))
      )
    )
  );

export { BY_VISITOR, movesOf };
