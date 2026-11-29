import { catchError, map, type Observable, of, switchMap, take } from 'rxjs';
import type { Later, OpeningStatus } from './opening-hours';
import type { HoursPlace, HoursReader, LoadHoursReader } from './show-opening-hours';

type ListedHours = {
  readonly places: readonly HoursPlace[];
  readonly later?: Later;
};

type ListedStatuses = ReadonlyMap<string, OpeningStatus>;

type Opening = 'open' | 'closed' | 'unknown';

type ShowListedHoursPorts = {
  readonly loadHoursReader: LoadHoursReader;
};

type ShowListedHoursInputs = {
  readonly listed: Observable<ListedHours>;
  readonly time: Observable<number>;
};

const NOTHING: ListedStatuses = new Map();

const statusOf =
  (reader: HoursReader, time: number, later: Later | undefined) =>
  ({ id, openingHours, where }: HoursPlace): readonly (readonly [string, OpeningStatus])[] => {
    const hours = openingHours === undefined ? undefined : reader.readOpeningHours(openingHours, where);
    if (hours === undefined) {
      return [];
    }
    return [[id, later === undefined ? reader.statusAt(hours, time) : reader.statusLater(hours, time, later)]];
  };

const statusesOf =
  (loadHoursReader: LoadHoursReader, time: Observable<number>) =>
  ({ places, later }: ListedHours): Observable<ListedStatuses> =>
    places.length === 0
      ? of(NOTHING)
      : loadHoursReader().pipe(
          switchMap((reader) =>
            time.pipe(
              take(1),
              map((now) => new Map(places.flatMap(statusOf(reader, now, later))))
            )
          ),
          catchError(() => of(NOTHING))
        );

const OPENING_OF_STATE: Readonly<Record<OpeningStatus['state'], Opening>> = {
  open: 'open',
  closed: 'closed',
  uncertain: 'unknown'
};

const openingsOf = (statuses: ListedStatuses): ReadonlyMap<string, Opening> =>
  new Map([...statuses].map(([id, { state }]) => [id, OPENING_OF_STATE[state]]));

const showListedHours =
  ({ loadHoursReader }: ShowListedHoursPorts) =>
  ({ listed, time }: ShowListedHoursInputs): Observable<ListedStatuses> =>
    listed.pipe(switchMap(statusesOf(loadHoursReader, time)));

export { type ListedHours, type ListedStatuses, openingsOf, showListedHours };
