import { filter, map, type Observable } from 'rxjs';
import type { Coordinates, InspectedSpot } from './inspect-point';

type LookedFor = Extract<InspectedSpot, { readonly kind: 'looking' }>;

const isTouched = (state: InspectedSpot): state is LookedFor => state.kind === 'looking' && state.shared === undefined;

const spotsTouched = (spot$: Observable<InspectedSpot>): Observable<Coordinates> =>
  spot$.pipe(
    filter(isTouched),
    map(({ spot }) => spot)
  );

export { spotsTouched };
