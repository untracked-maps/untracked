import { from, type Observable, switchMap } from 'rxjs';
import type { Itineraries, Plan } from '../../domain/itinerary';

const lazyPlan: Plan = (start, end, mode, time): Observable<Itineraries> =>
  from(import('../fake/staircase-engine')).pipe(switchMap(({ staircaseEngine }) => staircaseEngine(start, end, mode, time)));

export { lazyPlan };
