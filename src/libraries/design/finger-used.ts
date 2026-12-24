import { fromEvent, map, merge, type Observer } from 'rxjs';

const fingerWatched =
  (used: Observer<boolean>) =>
  (root: EventTarget): (() => void) => {
    const subscription = merge(
      fromEvent<PointerEvent>(root, 'pointerdown').pipe(map(({ pointerType }) => pointerType === 'touch')),
      fromEvent(root, 'keydown').pipe(map(() => false))
    ).subscribe(used);
    return (): void => subscription.unsubscribe();
  };

export { fingerWatched };
