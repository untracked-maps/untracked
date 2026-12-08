import { from, type Observable, switchMap } from 'rxjs';
import type { Itineraries, Plan } from '../../domain/itinerary';

const lazyPlan: Plan = (start, end, mode, departure): Observable<Itineraries> =>
  from(import('../fake/staircase-engine')).pipe(
    switchMap(({ staircaseEngine }) => staircaseEngine(start, end, mode, departure))
  );

export { lazyPlan };
