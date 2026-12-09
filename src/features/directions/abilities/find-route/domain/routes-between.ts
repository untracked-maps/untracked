import { map, merge, type Observable, scan, startWith, take } from 'rxjs';
import { MODES } from '../../../domain/mode';
import type { Itineraries, Plan } from './itinerary';
import type { Found } from './route-choice';
import type { TripTime } from './trip';
import { planTimeOf } from './trip-edits';
import type { Ends } from './trip-ends';

type PlanPorts = { readonly plan: Plan; readonly now: () => Date };

const routesBetween =
  ({ plan, now }: PlanPorts) =>
  ({ from, via, to }: Ends, when: TripTime | undefined): Observable<Found> => {
    const time = planTimeOf(when, now);
    return merge(
      ...MODES.map((mode) =>
        plan(from, to, mode, via === undefined ? time : { ...time, via }).pipe(
          take(1),
          map((itineraries): Itineraries => (via === undefined ? itineraries : [itineraries[0]])),
          map((itineraries): Found => ({ [mode]: itineraries }))
        )
      )
    ).pipe(
      scan((routes: Found, found: Found): Found => ({ ...routes, ...found }), {}),
      startWith({})
    );
  };

export { routesBetween };
