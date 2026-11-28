import { from, ignoreElements, type Observable, switchMap, take } from 'rxjs';
import type { HoursReader, LoadHoursReader } from '../../domain/show-opening-hours';

const lazyOpeningHours: LoadHoursReader = (): Observable<HoursReader> => from(import('../../domain/opening-hours'));

const preloadedOpeningHours = (shown: Observable<unknown>): Observable<never> =>
  shown.pipe(
    take(1),
    switchMap(() => lazyOpeningHours()),
    ignoreElements()
  );

export { lazyOpeningHours, preloadedOpeningHours };
