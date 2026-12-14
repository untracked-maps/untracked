import type { Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import { EMPTY, filter, fromEvent, map, merge, Observable, of, startWith, switchMap, take, tap, withLatestFrom } from 'rxjs';
import { heldFrom, type Vibrate } from '#libraries/design/long-press';
import {
  type Coordinates,
  type Press,
  type Touch,
  type TouchedPlace,
  type TouchOutcome,
  touchTheMap
} from '../../domain/touch-the-map';

type ScreenPoint = {
  readonly x: number;
  readonly y: number;
};

type PlaceAt = (map: MapLibreMap, point: ScreenPoint) => TouchedPlace | undefined;

type TakenPlace = Pick<TouchedPlace, 'name' | 'at'>;

type ClaimedAt = (map: MapLibreMap, point: ScreenPoint) => boolean;

type MapTouchPorts = {
  readonly placeAt: PlaceAt;
  readonly vibrate: Vibrate;
  readonly claimedAt?: ClaimedAt;
};

type MapTouchActions = MapTouchPorts & {
  readonly sheetOpen: Observable<boolean>;
  readonly picking?: Observable<boolean>;
  readonly directing?: Observable<boolean>;
  readonly onOpenPlace: (id: string) => void;
  readonly onInspect: (spot: Coordinates) => void;
  readonly onClose: () => void;
  readonly onTakeSpot?: (spot: Coordinates) => void;
  readonly onTakePlace?: (place: TakenPlace) => void;
};

const mouseEvents =
  (target: MapLibreMap) =>
  (type: 'click' | 'contextmenu'): Observable<ScreenPoint> =>
    new Observable<ScreenPoint>((subscriber) => {
      const listener = ({ point }: MapMouseEvent): void => subscriber.next(point);
      target.on(type, listener);
      return (): void => {
        target.off(type, listener);
      };
    });

const pointOf = (target: MapLibreMap, { clientX, clientY }: PointerEvent): ScreenPoint => {
  const { left, top } = target.getCanvasContainer().getBoundingClientRect();
  return { x: clientX - left, y: clientY - top };
};

const touchAt =
  (target: MapLibreMap, placeAt: PlaceAt, press: Press) =>
  (point: ScreenPoint): Touch => {
    const { lng, lat } = target.unproject([point.x, point.y]).wrap();
    return { press, spot: { longitude: lng, latitude: lat }, place: placeAt(target, point) };
  };

const longPressesOf = (target: MapLibreMap, vibrate: Vibrate, down: PointerEvent | undefined): Observable<ScreenPoint> =>
  merge(
    down === undefined
      ? EMPTY
      : heldFrom(target.getCanvasContainer(), down, vibrate).pipe(map((start) => pointOf(target, start))),
    mouseEvents(target)('contextmenu')
  );

const firstOfGesture =
  (target: MapLibreMap, { placeAt, vibrate, claimedAt }: MapTouchPorts) =>
  (down: PointerEvent | undefined): Observable<Touch> =>
    merge(
      longPressesOf(target, vibrate, down).pipe(map(touchAt(target, placeAt, 'long press'))),
      mouseEvents(target)('click').pipe(
        filter((point) => claimedAt?.(target, point) !== true),
        map(touchAt(target, placeAt, 'touch'))
      )
    ).pipe(take(1));

type Modes = {
  readonly picking: Observable<boolean>;
  readonly directing: Observable<boolean>;
};

const touchesOf = (target: MapLibreMap, ports: MapTouchPorts, { picking, directing }: Modes): Observable<Touch> =>
  fromEvent<PointerEvent>(target.getCanvasContainer(), 'pointerdown').pipe(
    startWith(undefined),
    withLatestFrom(picking.pipe(startWith(false)), directing.pipe(startWith(false))),
    switchMap(([down, pickingNow, directingNow]) =>
      firstOfGesture(
        target,
        ports
      )(down).pipe(map((touch): Touch => ({ ...touch, picking: pickingNow, directing: directingNow })))
    )
  );

const IGNORED = (): void => undefined;

const followed =
  ({ onOpenPlace, onInspect, onClose, onTakeSpot = IGNORED, onTakePlace = IGNORED }: MapTouchActions) =>
  (outcome: TouchOutcome): void => {
    switch (outcome.kind) {
      case 'take spot':
        onTakeSpot(outcome.spot);
        break;
      case 'take place':
        onTakePlace({ name: outcome.name, at: outcome.at });
        break;
      case 'open place':
        onOpenPlace(outcome.id);
        break;
      case 'inspect spot':
        onInspect(outcome.spot);
        break;
      case 'nothing':
        break;
      default:
        onClose();
    }
  };

const touchedMapOverlay =
  (actions: MapTouchActions) =>
  (target: MapLibreMap): Observable<TouchOutcome> =>
    touchTheMap({
      touched: touchesOf(target, actions, {
        picking: actions.picking ?? of(false),
        directing: actions.directing ?? of(false)
      }),
      sheetOpen: actions.sheetOpen
    }).pipe(tap(followed(actions)));

export { touchedMapOverlay };
