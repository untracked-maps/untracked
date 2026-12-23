import { fromEvent, map, merge, type Observable, of, ReplaySubject, startWith, switchMap, take } from 'rxjs';
import type { ShowCompassPorts } from '../../domain/show-compass';

type OrientedMap = {
  readonly on: (type: string, listener: (event: unknown) => void) => unknown;
  readonly off: (type: string, listener: (event: unknown) => void) => unknown;
  readonly getBearing: () => number;
  readonly getPitch: () => number;
  readonly isMoving: () => boolean;
  readonly easeTo: (camera: { readonly bearing: number; readonly pitch: number }) => unknown;
  readonly getCanvas: () => { readonly focus: (options: FocusOptions) => void };
};

type MapOrientation = ShowCompassPorts & {
  readonly watch: (map: OrientedMap) => void;
};

const onceStill = (target: OrientedMap): Observable<unknown> =>
  target.isMoving() ? fromEvent(target, 'moveend').pipe(take(1)) : of(undefined);

const mapLibreOrientation = (): MapOrientation => {
  const maps$ = new ReplaySubject<OrientedMap>(1);
  return {
    watch: (target): void => maps$.next(target),
    orientations: () =>
      maps$.pipe(
        switchMap((target) =>
          merge(fromEvent(target, 'rotate'), fromEvent(target, 'pitch')).pipe(
            startWith(undefined),
            map(() => ({ bearing: target.getBearing(), pitch: target.getPitch() }))
          )
        )
      ),
    putNorthUp: (): void => {
      maps$
        .subscribe((target) => {
          target.getCanvas().focus({ preventScroll: true });
          onceStill(target).subscribe(() => target.easeTo({ bearing: 0, pitch: 0 }));
        })
        .unsubscribe();
    }
  };
};

export { mapLibreOrientation };
