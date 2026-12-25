import { combineLatest, forkJoin, map, type Observable, of, startWith, switchMap, take } from 'rxjs';
import { type Coordinates, metresBetween } from '../../../domain/distance';
import { expectsHours } from '../../../domain/expects-hours';
import { SCALE } from './earn-points';

type NearbyPlace = {
  readonly id: string;
  readonly name: string;
  readonly kind?: string;
  readonly coordinates: Coordinates;
  readonly openingHours?: string;
};

type PlaceAway = {
  readonly place: NearbyPlace;
  readonly metres: number;
};

type ToDo = PlaceAway & {
  readonly missing: 'hours' | 'review';
  readonly points: number;
};

type Known = {
  readonly reviewed: (place: NearbyPlace) => Observable<boolean>;
  readonly hoursGiven: (place: NearbyPlace) => Observable<boolean>;
};

type ToDoNearbyPorts = Known & {
  readonly places: () => Observable<readonly NearbyPlace[]>;
};

type ToDoNearbyInputs = {
  readonly positions: Observable<Coordinates | undefined>;
  readonly changes: Observable<unknown>;
};

const NEAR_METRES = 300;

const MOST_TO_DO = 5;

const missesHours = ({ kind, openingHours }: NearbyPlace): boolean => expectsHours(kind) && openingHours === undefined;

const reviewToDo = (away: PlaceAway, { reviewed }: Known): Observable<readonly ToDo[]> =>
  reviewed(away.place).pipe(
    take(1),
    map((done: boolean): readonly ToDo[] => (done ? [] : [{ ...away, missing: 'review', points: SCALE.review }]))
  );

const toDoOf =
  (known: Known) =>
  (away: PlaceAway): Observable<readonly ToDo[]> =>
    missesHours(away.place)
      ? known.hoursGiven(away.place).pipe(
          take(1),
          switchMap((given: boolean) =>
            given ? reviewToDo(away, known) : of([{ ...away, missing: 'hours', points: SCALE.hours } as const])
          )
        )
      : reviewToDo(away, known);

const nearestOf = (position: Coordinates, places: readonly NearbyPlace[]): readonly PlaceAway[] =>
  places
    .map((place) => ({ place, metres: metresBetween(position, place.coordinates) }))
    .filter(({ metres }) => Math.trunc(metres) <= NEAR_METRES)
    .toSorted((one, other) => one.metres - other.metres);

const toDoAround =
  (known: Known) =>
  (position: Coordinates, places: readonly NearbyPlace[]): Observable<readonly ToDo[]> => {
    const nearest = nearestOf(position, places);
    return nearest.length === 0
      ? of([])
      : forkJoin(nearest.map(toDoOf(known))).pipe(map((found) => found.flat().slice(0, MOST_TO_DO)));
  };

const toDoNearby =
  (ports: ToDoNearbyPorts) =>
  ({ positions, changes }: ToDoNearbyInputs): Observable<readonly ToDo[] | undefined> =>
    combineLatest([positions, ports.places(), changes.pipe(startWith(undefined))]).pipe(
      switchMap(([position, places]) => (position === undefined ? of(undefined) : toDoAround(ports)(position, places)))
    );

export { type NearbyPlace, type ToDo, toDoNearby };
