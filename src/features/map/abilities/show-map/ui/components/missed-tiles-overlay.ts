import type { Map as MapLibreMap, Tile } from 'maplibre-gl';
import { buffer, filter, fromEvent, map, type Observable, switchMap, take, tap, timer } from 'rxjs';

type Failure = {
  readonly sourceId?: string;
  readonly tile?: Pick<Tile, 'tileID'>;
};

type MissedTile = {
  readonly source: string;
  readonly at: Tile['tileID']['canonical'];
};

const PAUSE_BETWEEN_TRIES = 2000;

const TRIES = 3;

const missedBy = ({ sourceId, tile }: Failure): MissedTile | undefined =>
  sourceId === undefined || tile === undefined ? undefined : { source: sourceId, at: tile.tileID.canonical };

const sourcesOf = (missed: readonly MissedTile[]): readonly string[] => [...new Set(missed.map(({ source }) => source))];

const askAgain = (target: MapLibreMap, missed: readonly MissedTile[]): void => {
  const typeOf = (source: string): string | undefined => target.getSource(source)?.type;
  missed.filter(({ source }) => typeOf(source) === 'vector').map(({ source, at }) => target.refreshTiles(source, [at]));
  sourcesOf(missed)
    .filter((source) => typeOf(source) === 'raster')
    .map((source) => target.refreshTiles(source));
};

const missedTilesOverlay =
  (returns$: Observable<unknown>) =>
  (target: MapLibreMap): Observable<readonly MissedTile[]> =>
    fromEvent<Failure>(target, 'error').pipe(
      map(missedBy),
      filter((missed) => missed !== undefined),
      buffer(returns$.pipe(switchMap(() => timer(0, PAUSE_BETWEEN_TRIES).pipe(take(TRIES))))),
      tap((missed) => askAgain(target, missed))
    );

export { missedTilesOverlay };
