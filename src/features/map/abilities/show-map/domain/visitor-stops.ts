import { debounceTime, filter, type Observable } from 'rxjs';
import type { MapView } from './show-map';

type MapBounds = {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
};

type MapMove = MapView & {
  readonly bounds: MapBounds;
  readonly byVisitor: boolean;
};

const SETTLING_MILLISECONDS = 350;

const isTheVisitors = ({ byVisitor }: MapMove): boolean => byVisitor;

const stopsByVisitor = (moves$: Observable<MapMove>): Observable<MapMove> =>
  moves$.pipe(debounceTime(SETTLING_MILLISECONDS), filter(isTheVisitors));

export { type MapMove, stopsByVisitor };
