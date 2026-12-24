import type { Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import {
  delay,
  EMPTY,
  filter,
  fromEvent,
  map,
  merge,
  Observable,
  of,
  startWith,
  switchMap,
  take,
  tap,
  withLatestFrom
} from 'rxjs';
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

type BikeStationAt = (map: MapLibreMap, point: ScreenPoint) => string | undefined;

type ClaimedAt = (map: MapLibreMap, point: ScreenPoint) => boolean;

type MapTouchPorts = {
  readonly placeAt: PlaceAt;
  readonly vibrate: Vibrate;
  readonly claimedAt?: ClaimedAt;
  readonly bikeStationAt?: BikeStationAt;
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
  readonly onBikeStation?: (id: string) => void;
};

const SECOND_TOUCH_WITHIN = 300;

const SECOND_TOUCH_NEAR = 30;

const mouseEvents =
  (target: MapLibreMap) =>
  (type: 'click' | 'contextmenu'): Observable<MapMouseEvent> =>
    new Observable<MapMouseEvent>((subscriber) => {
      const listener = (event: MapMouseEvent): void => subscriber.next(event);
      target.on(type, listener);
      return (): void => {
        target.off(type, listener);
      };
    });

const pointOf = (target: MapLibreMap, { clientX, clientY }: PointerEvent): ScreenPoint => {
  const { left, top } = target.getCanvasContainer().getBoundingClientRect();
  return { x: clientX - left, y: clientY - top };
};

const isSecondTouch = (target: MapLibreMap, down: PointerEvent, last: MapMouseEvent): boolean => {
  const { x, y } = pointOf(target, down);
  return (
    down.timeStamp - last.originalEvent.timeStamp < SECOND_TOUCH_WITHIN &&
    Math.hypot(x - last.point.x, y - last.point.y) <= SECOND_TOUCH_NEAR
  );
};

const touchAt =
  (target: MapLibreMap, { placeAt, bikeStationAt }: MapTouchPorts, press: Press) =>
  (point: ScreenPoint): Touch => {
    const { lng, lat } = target.unproject([point.x, point.y]).wrap();
    return {
      press,
      spot: { longitude: lng, latitude: lat },
      place: placeAt(target, point),
      bikeStation: bikeStationAt?.(target, point)
    };
  };

const longPressesOf = (target: MapLibreMap, vibrate: Vibrate, down: PointerEvent | undefined): Observable<ScreenPoint> =>
  merge(
    down === undefined
      ? EMPTY
      : heldFrom(target.getCanvasContainer(), down, vibrate).pipe(map((start) => pointOf(target, start))),
    mouseEvents(target)('contextmenu').pipe(map(({ point }) => point))
  );

const singleTouchesOf = (target: MapLibreMap, ports: MapTouchPorts): Observable<Touch> =>
  mouseEvents(target)('click').pipe(
    map(({ point }) => point),
    filter((point) => ports.claimedAt?.(target, point) !== true),
    map(touchAt(target, ports, 'touch')),
    delay(SECOND_TOUCH_WITHIN)
  );

const firstOfGesture = (
  target: MapLibreMap,
  ports: MapTouchPorts,
  down: PointerEvent | undefined,
  last: MapMouseEvent | undefined
): Observable<Touch> =>
  merge(
    longPressesOf(target, ports.vibrate, down).pipe(map(touchAt(target, ports, 'long press'))),
    down !== undefined && last !== undefined && isSecondTouch(target, down, last) ? EMPTY : singleTouchesOf(target, ports)
  ).pipe(take(1));

type Modes = {
  readonly picking: Observable<boolean>;
  readonly directing: Observable<boolean>;
};

const touchesOf = (target: MapLibreMap, ports: MapTouchPorts, { picking, directing }: Modes): Observable<Touch> =>
  fromEvent<PointerEvent>(target.getCanvasContainer(), 'pointerdown').pipe(
    startWith(undefined),
    withLatestFrom(
      picking.pipe(startWith(false)),
      directing.pipe(startWith(false)),
      mouseEvents(target)('click').pipe(startWith(undefined))
    ),
    switchMap(([down, pickingNow, directingNow, last]) =>
      firstOfGesture(target, ports, down, last).pipe(
        map((touch): Touch => ({ ...touch, picking: pickingNow, directing: directingNow }))
      )
    )
  );

const takenForTrip = (
  { onTakeSpot, onTakePlace }: MapTouchActions,
  outcome: Extract<TouchOutcome, { readonly kind: 'take spot' | 'take place' }>
): void => {
  if (outcome.kind === 'take spot') {
    onTakeSpot?.(outcome.spot);
  } else {
    onTakePlace?.({ name: outcome.name, at: outcome.at });
  }
};

const followed =
  (actions: MapTouchActions) =>
  (outcome: TouchOutcome): void => {
    switch (outcome.kind) {
      case 'tell bike station':
        actions.onBikeStation?.(outcome.id);
        break;
      case 'take spot':
      case 'take place':
        takenForTrip(actions, outcome);
        break;
      case 'open place':
        actions.onOpenPlace(outcome.id);
        break;
      case 'inspect spot':
        actions.onInspect(outcome.spot);
        break;
      case 'nothing':
        break;
      default:
        actions.onClose();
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
