import { filter, fromEvent, map, withLatestFrom } from 'rxjs';

type Finger = Pick<Touch, 'clientX' | 'clientY'>;

type Scroller = Pick<Element, 'scrollTop' | 'scrollHeight' | 'clientHeight'>;

type Sight = {
  readonly scrollersOf: (event: Event) => readonly Scroller[];
  readonly scrollsSideways: (event: Event) => boolean;
  readonly zoom: () => number;
};

const ZOOMED = 1.01;

const hasRoom =
  (dy: number) =>
  ({ scrollTop, scrollHeight, clientHeight }: Scroller): boolean =>
    Math.sign(dy) === 1 ? scrollTop > 0 : scrollHeight - clientHeight - scrollTop >= 1;

const onlyFinger = ({ touches }: TouchEvent): Finger | undefined => (touches.length === 1 ? touches[0] : undefined);

const isLetThrough =
  ({ scrollersOf, scrollsSideways }: Sight, event: TouchEvent) =>
  (dx: number, dy: number): boolean =>
    (Math.abs(dx) > Math.abs(dy) && scrollsSideways(event)) || scrollersOf(event).some(hasRoom(dy));

const movesThePage =
  (sight: Sight) =>
  ([event, start]: readonly [TouchEvent, Finger | undefined]): boolean => {
    const finger = onlyFinger(event);
    if (start === undefined || finger === undefined || sight.zoom() > ZOOMED) {
      return false;
    }
    const dx = finger.clientX - start.clientX;
    const dy = finger.clientY - start.clientY;
    return Math.hypot(dx, dy) > 0 && !isLetThrough(sight, event)(dx, dy);
  };

const heldPage = (page: EventTarget, sight: Sight) => (): (() => void) => {
  const start$ = fromEvent<TouchEvent>(page, 'touchstart', { capture: true, passive: true }).pipe(map(onlyFinger));
  const subscription = fromEvent<TouchEvent>(page, 'touchmove', { capture: true, passive: false })
    .pipe(withLatestFrom(start$), filter(movesThePage(sight)))
    .subscribe(([event]) => event.preventDefault());
  return (): void => subscription.unsubscribe();
};

export { heldPage, type Scroller };
