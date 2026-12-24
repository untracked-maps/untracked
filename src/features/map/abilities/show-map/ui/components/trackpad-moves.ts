import { filter, fromEvent, type Observable, tap } from 'rxjs';

type WheelTurn = {
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly deltaMode: number;
  readonly deltaX: number;
  readonly deltaY: number;
  readonly wheelDeltaY?: number;
  readonly preventDefault: () => void;
};

type WheelOnMap = {
  readonly originalEvent: WheelTurn;
  readonly preventDefault: () => void;
};

type WheelListener = (event: WheelOnMap) => void;

type SlidMap = {
  readonly on: (type: 'wheel', listener: WheelListener) => unknown;
  readonly off: (type: 'wheel', listener: WheelListener) => unknown;
  readonly panBy: (
    offset: [number, number],
    options: { readonly duration: number },
    eventData: { readonly originalEvent: unknown }
  ) => unknown;
};

const PIXELS = 0;

const NOTCH = 120;

const MACOS_NOTCH = 4.000_244_140_625;

const TRACKPAD_RATIO = -3;

const isBetweenNotches = (deltaY: number, wheelDeltaY: number): boolean =>
  deltaY % MACOS_NOTCH !== 0 && (wheelDeltaY === TRACKPAD_RATIO * deltaY || wheelDeltaY % NOTCH !== 0);

const isSlide = ({ originalEvent }: WheelOnMap): boolean => {
  const { ctrlKey, metaKey, deltaMode } = originalEvent;
  if (ctrlKey || metaKey || deltaMode !== PIXELS) {
    return false;
  }
  const { deltaX, deltaY, wheelDeltaY = 0 } = originalEvent;
  return deltaX !== 0 || isBetweenNotches(deltaY, wheelDeltaY);
};

const slid =
  (map: SlidMap) =>
  (wheel: WheelOnMap): void => {
    const { originalEvent } = wheel;
    wheel.preventDefault();
    originalEvent.preventDefault();
    map.panBy([originalEvent.deltaX, originalEvent.deltaY], { duration: 0 }, { originalEvent });
  };

const trackpadOverlay = (map: SlidMap): Observable<WheelOnMap> =>
  fromEvent<WheelOnMap>(map, 'wheel').pipe(filter(isSlide), tap(slid(map)));

export { trackpadOverlay };
