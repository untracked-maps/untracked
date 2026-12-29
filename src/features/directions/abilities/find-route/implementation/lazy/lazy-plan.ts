import { from, type Observable, switchMap } from 'rxjs';
import { quietlyWhenOnline } from '#libraries/network/when-online';
import type { Itinerary, Plan } from '../../domain/itinerary';

const lazyPlan: Plan = (start, end, mode, time): Observable<readonly Itinerary[]> =>
  from(quietlyWhenOnline(() => import('../fake/staircase-engine'))).pipe(
    switchMap(({ staircaseEngine }) => staircaseEngine(start, end, mode, time))
  );

export { lazyPlan };
