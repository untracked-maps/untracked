import { filter, fromEvent, merge, scan } from 'rxjs';

type Touch = {
  readonly timeStamp: number;
  readonly clientX: number;
  readonly clientY: number;
};

const MOST_APART = 30;

const isSecondTouch = (first: Touch, second: Touch, within: number): boolean =>
  second.timeStamp - first.timeStamp < within &&
  Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY) <= MOST_APART;

const DOUBLE_TOUCH_WITHIN = 500;

const ECHO_WITHIN = 1000;

const HEARD_BY_THE_PAGE = ['touchstart', 'touchend', 'mousedown', 'mouseup', 'click', 'dblclick', 'cancel'] as const;

const ECHOES: readonly string[] = ['dblclick', 'cancel'];

type Heard = MouseEvent | TouchEvent;

const isFinger = (event: Heard): event is TouchEvent => 'changedTouches' in event;

const touchesOf = (event: Heard): readonly Touch[] =>
  isFinger(event)
    ? Array.from(event.changedTouches, ({ clientX, clientY }) => ({ timeStamp: event.timeStamp, clientX, clientY }))
    : [event];

type Press = {
  readonly touch: Touch;
  readonly inside: boolean;
};

type Before = {
  readonly press?: Press | undefined;
  readonly dropped?: boolean;
};

type Told = Before & {
  readonly event: Heard;
};

const NOTHING_BEFORE: Before = {};

const repeats = (first: Touch, dropped: boolean | undefined, event: Heard): boolean =>
  ECHOES.includes(event.type)
    ? dropped === true && event.timeStamp - first.timeStamp < ECHO_WITHIN
    : touchesOf(event).every((touch) => isSecondTouch(first, touch, DOUBLE_TOUCH_WITHIN));

const hasPlace = ({ clientX, clientY }: MouseEvent): boolean => clientX + clientY > 0;

const isPress = (event: Heard): event is MouseEvent => event.type === 'mousedown';

const toldAfter =
  (root: EventTarget) =>
  ({ press, dropped }: Before, event: Heard): Told => {
    const inside = event.composedPath().includes(root);
    if (press !== undefined && press.inside !== inside && repeats(press.touch, dropped, event)) {
      return { event, press, dropped: true };
    }
    return { event, press: isPress(event) && hasPlace(event) ? { touch: event, inside } : press, dropped: false };
  };

const secondTouchDropped =
  (page: EventTarget) =>
  (root: EventTarget): (() => void) => {
    const seconds = merge(...HEARD_BY_THE_PAGE.map((type) => fromEvent<Heard>(page, type, { capture: true }))).pipe(
      scan<Heard, Told, Before>(toldAfter(root), NOTHING_BEFORE),
      filter(({ dropped }) => dropped === true)
    );
    const subscription = seconds.subscribe(({ event }) => {
      event.stopPropagation();
      if (!isFinger(event)) {
        event.preventDefault();
      }
    });
    return (): void => subscription.unsubscribe();
  };

export { isSecondTouch, secondTouchDropped };
