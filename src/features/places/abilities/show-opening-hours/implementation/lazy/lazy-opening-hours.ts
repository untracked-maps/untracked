import { from, ignoreElements, map, type Observable, switchMap, take } from 'rxjs';
import { quietlyWhenOnline, whenOnline } from '#libraries/network/when-online';
import type { HoursReader, LoadHoursReader } from '../../domain/show-opening-hours';

type ReadHours = HoursReader['readOpeningHours'];

const withoutError =
  (read: ReadHours): ReadHours =>
  (value, where): ReturnType<ReadHours> => {
    try {
      return read(value, where);
    } catch {
      return undefined;
    }
  };

const readerWithoutError = (reader: HoursReader): HoursReader => ({
  ...reader,
  readOpeningHours: withoutError(reader.readOpeningHours)
});

const readerLoadedBy = (load: typeof whenOnline): Observable<HoursReader> =>
  from(load(() => import('../../domain/opening-hours'))).pipe(map(readerWithoutError));

const lazyOpeningHours: LoadHoursReader = (): Observable<HoursReader> => readerLoadedBy(whenOnline);

const preloadedOpeningHours = (shown: Observable<unknown>): Observable<never> =>
  shown.pipe(
    take(1),
    switchMap(() => readerLoadedBy(quietlyWhenOnline)),
    ignoreElements()
  );

export { lazyOpeningHours, preloadedOpeningHours };
