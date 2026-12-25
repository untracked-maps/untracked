import type { Map as MapLibreMap } from 'maplibre-gl';
import {
  animationFrames,
  debounceTime,
  filter,
  fromEvent,
  last,
  map,
  type Observable,
  startWith,
  switchMap,
  take,
  tap
} from 'rxjs';
import { mapCoversOf } from '#libraries/design/map-covers';
import { type CameraMove, type FramingInputs, frameMap } from '../../domain/frame-map';
import type { MapMeasures } from '../../domain/map-measures';

const FRAMES_UNTIL_SHEETS_KNOW_THEIR_HEIGHT = 2;

const TURN_SETTLED_MILLIS = 150;

const VIEW_DECIMALS = 5;

const FRAMING = { framing: true } as const;

type Move = Partial<typeof FRAMING>;

type Screen = { readonly width: number; readonly height: number };

const screenOf = (mapLibre: MapLibreMap): Screen => {
  const { clientWidth: width, clientHeight: height } = mapLibre.getContainer();
  return { width, height };
};

const isTurned = (before: Screen, after: Screen): boolean =>
  before.width !== after.width && before.width > before.height !== after.width > after.height;

const viewOf = (mapLibre: MapLibreMap): string => {
  const { lng, lat } = mapLibre.getCenter();
  return [lng, lat, mapLibre.getZoom(), mapLibre.getBearing(), mapLibre.getPitch()]
    .map((part) => part.toFixed(VIEW_DECIMALS))
    .join();
};

const ownMoves = (mapLibre: MapLibreMap, type: 'movestart' | 'moveend'): Observable<unknown> =>
  fromEvent<Move>(mapLibre, type).pipe(
    filter(({ framing }) => framing === true),
    startWith(undefined)
  );

const turned = (mapLibre: MapLibreMap) => (): Observable<unknown> =>
  ownMoves(mapLibre, 'movestart').pipe(
    map(() => screenOf(mapLibre)),
    switchMap((screen) =>
      ownMoves(mapLibre, 'moveend').pipe(
        map(() => viewOf(mapLibre)),
        switchMap((view) =>
          fromEvent(mapLibre, 'resize').pipe(
            startWith(undefined),
            debounceTime(TURN_SETTLED_MILLIS),
            filter(() => isTurned(screen, screenOf(mapLibre)) && viewOf(mapLibre) === view)
          )
        )
      )
    )
  );

const measuresOf = (mapLibre: MapLibreMap): MapMeasures => ({
  width: mapLibre.getContainer().clientWidth,
  height: mapLibre.getContainer().clientHeight,
  zoom: mapLibre.getZoom(),
  ...mapCoversOf(document)
});

const measured = (mapLibre: MapLibreMap) => (): Observable<MapMeasures> =>
  animationFrames().pipe(
    take(FRAMES_UNTIL_SHEETS_KNOW_THEIR_HEIGHT),
    last(),
    map(() => measuresOf(mapLibre))
  );

const moved =
  (mapLibre: MapLibreMap) =>
  (move: CameraMove): void => {
    if (move.kind === 'flight') {
      mapLibre.flyTo(
        {
          center: [move.center.longitude, move.center.latitude],
          zoom: move.zoom,
          offset: [move.offset.right, move.offset.down],
          duration: move.duration,
          essential: move.essential
        },
        FRAMING
      );
    } else {
      mapLibre.fitBounds(
        [
          [move.bounds.west, move.bounds.south],
          [move.bounds.east, move.bounds.north]
        ],
        { padding: move.padding, maxZoom: move.maxZoom, duration: move.duration, essential: move.essential },
        FRAMING
      );
    }
  };

const framingOverlay =
  (inputs: FramingInputs) =>
  (mapLibre: MapLibreMap): Observable<CameraMove> =>
    frameMap({ measure: measured(mapLibre), turns: turned(mapLibre) })(inputs).pipe(tap(moved(mapLibre)));

export { framingOverlay };
