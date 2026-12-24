import { filter, fromEvent, switchMap } from 'rxjs';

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

const secondTouchDropped =
  (page: EventTarget) =>
  (root: EventTarget): (() => void) => {
    const seconds = fromEvent<MouseEvent>(root, 'mousedown').pipe(
      switchMap((first) =>
        fromEvent<MouseEvent>(page, 'click', { capture: true }).pipe(
          filter((second) => isSecondTouch(first, second, DOUBLE_TOUCH_WITHIN) && !second.composedPath().includes(root))
        )
      )
    );
    const subscription = seconds.subscribe((second) => {
      second.preventDefault();
      second.stopPropagation();
    });
    return (): void => subscription.unsubscribe();
  };

export { isSecondTouch, secondTouchDropped, type Touch };
