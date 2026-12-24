import { combineLatest, map, type Observable } from 'rxjs';

type Identified = {
  readonly id: string;
};

const apartFromMyPlaces =
  (mine$: Observable<readonly Identified[]>) =>
  <Place extends Identified>(places$: Observable<readonly Place[]>): Observable<readonly Place[]> =>
    combineLatest([places$, mine$.pipe(map((mine) => new Set(mine.map(({ id }) => id))))]).pipe(
      map(([places, mine]) => places.filter(({ id }) => !mine.has(id)))
    );

const savedAs = <Place extends Identified>(mine: readonly Place[], id: string): { readonly known?: Place } => {
  const known = mine.find((place) => place.id === id);
  return known === undefined ? {} : { known };
};

export { apartFromMyPlaces, savedAs };
