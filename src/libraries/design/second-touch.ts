import { filter, fromEvent, merge, switchMap } from 'rxjs';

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

const HEARD_BY_THE_PAGE = ['touchstart', 'touchend', 'mousedown', 'mouseup', 'click', 'dblclick'] as const;

const isFinger = (event: MouseEvent | TouchEvent): event is TouchEvent => 'changedTouches' in event;

const touchesOf = (event: MouseEvent | TouchEvent): readonly Touch[] =>
  isFinger(event)
    ? Array.from(event.changedTouches, ({ clientX, clientY }) => ({ timeStamp: event.timeStamp, clientX, clientY }))
    : [event];

const secondTouchDropped =
  (page: EventTarget) =>
  (root: EventTarget): (() => void) => {
    const seconds = fromEvent<MouseEvent>(root, 'mousedown').pipe(
      switchMap((first) =>
        merge(...HEARD_BY_THE_PAGE.map((type) => fromEvent<MouseEvent | TouchEvent>(page, type, { capture: true }))).pipe(
          filter(
            (second) =>
              touchesOf(second).every((touch) => isSecondTouch(first, touch, DOUBLE_TOUCH_WITHIN)) &&
              !second.composedPath().includes(root)
          )
        )
      )
    );
    const subscription = seconds.subscribe((second) => {
      second.stopPropagation();
      if (!isFinger(second)) {
        second.preventDefault();
      }
    });
    return (): void => subscription.unsubscribe();
  };

export { isSecondTouch, secondTouchDropped };
