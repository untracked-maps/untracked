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

type ToDo = {
  readonly place: NearbyPlace;
  readonly missing: 'hours' | 'review';
  readonly points: number;
};

type ToDoNearbyPorts = {
  readonly places: () => Observable<readonly NearbyPlace[]>;
  readonly reviewed: (place: NearbyPlace) => Observable<boolean>;
};

type ToDoNearbyInputs = {
  readonly positions: Observable<Coordinates | undefined>;
  readonly changes: Observable<unknown>;
};

const NEAR_METRES = 300;

const MOST_TO_DO = 5;

const missesHours = ({ kind, openingHours }: NearbyPlace): boolean => expectsHours(kind) && openingHours === undefined;

const toDoOf =
  (reviewed: ToDoNearbyPorts['reviewed']) =>
  (place: NearbyPlace): Observable<readonly ToDo[]> =>
    missesHours(place)
      ? of([{ place, missing: 'hours', points: SCALE.hours }])
      : reviewed(place).pipe(
          take(1),
          map((done: boolean): readonly ToDo[] => (done ? [] : [{ place, missing: 'review', points: SCALE.review }]))
        );

const nearestOf = (position: Coordinates, places: readonly NearbyPlace[]): readonly NearbyPlace[] =>
  places
    .map((place) => ({ place, metres: metresBetween(position, place.coordinates) }))
    .filter(({ metres }) => Math.trunc(metres) <= NEAR_METRES)
    .toSorted((one, other) => one.metres - other.metres)
    .map(({ place }) => place);

const toDoAround =
  ({ reviewed }: ToDoNearbyPorts) =>
  (position: Coordinates, places: readonly NearbyPlace[]): Observable<readonly ToDo[]> => {
    const nearest = nearestOf(position, places);
    return nearest.length === 0
      ? of([])
      : forkJoin(nearest.map(toDoOf(reviewed))).pipe(map((found) => found.flat().slice(0, MOST_TO_DO)));
  };

const toDoNearby =
  (ports: ToDoNearbyPorts) =>
  ({ positions, changes }: ToDoNearbyInputs): Observable<readonly ToDo[] | undefined> =>
    combineLatest([positions, ports.places(), changes.pipe(startWith(undefined))]).pipe(
      switchMap(([position, places]) => (position === undefined ? of(undefined) : toDoAround(ports)(position, places)))
    );

export { type NearbyPlace, type ToDo, toDoNearby };
