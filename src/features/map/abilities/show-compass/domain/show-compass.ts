import { combineLatest, distinctUntilChanged, ignoreElements, map, merge, type Observable, startWith, tap } from 'rxjs';

type Orientation = {
  readonly bearing: number;
  readonly pitch: number;
};

type ShowCompassPorts = {
  readonly orientations: () => Observable<Orientation>;
  readonly putNorthUp: () => void;
};

type ShowCompassInputs = {
  readonly presses: Observable<unknown>;
  readonly guided: Observable<boolean>;
};

const isStraight = ({ bearing, pitch }: Orientation): boolean => bearing === 0 && pitch === 0;

const northOf = ({ bearing }: Orientation): number => (bearing === 0 ? 0 : -bearing);

const showCompass =
  ({ orientations, putNorthUp }: ShowCompassPorts) =>
  ({ presses, guided }: ShowCompassInputs): Observable<number | undefined> =>
    merge(
      combineLatest([orientations(), guided]).pipe(
        map(([orientation, isGuided]) => (isGuided || isStraight(orientation) ? undefined : northOf(orientation)))
      ),
      presses.pipe(tap(putNorthUp), ignoreElements())
    ).pipe(startWith(undefined), distinctUntilChanged());

export { type ShowCompassPorts, showCompass };
