import { filter, fromEvent, map, merge, type Observable, startWith, withLatestFrom } from 'rxjs';

type Root = EventTarget & { readonly matches: (selector: string) => boolean };

const BLUR_WITHIN = 1000;

const NEVER_PRESSED = Number.NEGATIVE_INFINITY;

const isOutside =
  (root: EventTarget) =>
  (event: Event): boolean =>
    !event.composedPath().includes(root);

const pressedOutsideAt = (page: EventTarget, root: EventTarget): Observable<number> =>
  fromEvent<Event>(page, 'pointerdown', { capture: true }).pipe(
    map((event) => (isOutside(root)(event) ? event.timeStamp : NEVER_PRESSED)),
    startWith(NEVER_PRESSED)
  );

const blurredByPress = (page: EventTarget, root: EventTarget): Observable<unknown> =>
  fromEvent<Event>(root, 'focusout').pipe(
    withLatestFrom(pressedOutsideAt(page, root)),
    filter(([{ timeStamp }, pressedAt]) => timeStamp - pressedAt < BLUR_WITHIN)
  );

const pressedUnfocused = (page: EventTarget, root: Root): Observable<unknown> =>
  fromEvent<Event>(page, 'mousedown').pipe(filter((event) => isOutside(root)(event) && !root.matches(':focus-within')));

const focusedElsewhere = (page: EventTarget, root: EventTarget): Observable<unknown> =>
  fromEvent<Event>(page, 'focusin').pipe(filter(isOutside(root)));

const leftForElsewhere =
  (page: EventTarget, leave: () => void) =>
  (root: Root): (() => void) => {
    const subscription = merge(blurredByPress(page, root), pressedUnfocused(page, root), focusedElsewhere(page, root))
      .pipe(map(() => undefined))
      .subscribe(leave);
    return (): void => subscription.unsubscribe();
  };

export { leftForElsewhere };
