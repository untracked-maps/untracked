import { type Observable, scan, startWith } from 'rxjs';
import type { Coordinates, Endpoint, Trip } from './trip';

type NamedPoint = {
  readonly name: string;
  readonly at: Coordinates;
};

const samePoint = (one: Coordinates, other: Coordinates): boolean =>
  one.longitude === other.longitude && one.latitude === other.latitude;

const renamed = (end: Endpoint, named: readonly NamedPoint[]): Endpoint => {
  const name = end.kind === 'point' ? named.find(({ at }) => samePoint(end.at, at))?.name : undefined;
  return end.kind === 'point' && name !== undefined ? { ...end, name } : end;
};

const withNames = <Shown extends { readonly trip: Trip }>(shown: Shown, named: readonly NamedPoint[]): Shown => ({
  ...shown,
  trip: {
    ...shown.trip,
    from: renamed(shown.trip.from, named),
    ...(shown.trip.via === undefined ? {} : { via: renamed(shown.trip.via, named) }),
    to: renamed(shown.trip.to, named)
  }
});

const namedOf = (names: Observable<NamedPoint>): Observable<readonly NamedPoint[]> =>
  names.pipe(
    scan((all: readonly NamedPoint[], named: NamedPoint): readonly NamedPoint[] => [named, ...all], []),
    startWith([])
  );

export { type NamedPoint, namedOf, withNames };
