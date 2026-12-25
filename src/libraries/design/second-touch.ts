import { filter, fromEvent, map, merge, scan, switchMap } from 'rxjs';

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

type Heard = {
  readonly event: MouseEvent | TouchEvent;
  readonly dropped: boolean;
};

const NOTHING_DROPPED = { dropped: false };

const heardAfter =
  (first: Touch, root: EventTarget) =>
  (before: Pick<Heard, 'dropped'>, event: MouseEvent | TouchEvent): Heard => {
    const endsWhatWasDropped = event.type === 'dblclick' && before.dropped;
    const second = touchesOf(event).every((touch) => isSecondTouch(first, touch, DOUBLE_TOUCH_WITHIN));
    return { event, dropped: (endsWhatWasDropped || second) && !event.composedPath().includes(root) };
  };

const secondTouchDropped =
  (page: EventTarget) =>
  (root: EventTarget): (() => void) => {
    const seconds = fromEvent<MouseEvent>(root, 'mousedown').pipe(
      switchMap((first) =>
        merge(...HEARD_BY_THE_PAGE.map((type) => fromEvent<MouseEvent | TouchEvent>(page, type, { capture: true }))).pipe(
          scan<MouseEvent | TouchEvent, Heard, Pick<Heard, 'dropped'>>(heardAfter(first, root), NOTHING_DROPPED),
          filter(({ dropped }) => dropped),
          map(({ event }) => event)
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
