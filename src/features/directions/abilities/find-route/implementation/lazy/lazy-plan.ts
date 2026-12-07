import { from, type Observable, switchMap } from 'rxjs';
import type { Itinerary, Plan } from '../../domain/itinerary';

const lazyPlan: Plan = (start, end, mode, departure): Observable<Itinerary> =>
  from(import('../fake/staircase-engine')).pipe(
    switchMap(({ staircaseEngine }) => staircaseEngine(start, end, mode, departure))
  );

export { lazyPlan };
