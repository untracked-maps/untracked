import { NEVER, type Observable, of, Subject, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Bike } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute } from './find-route';
import type { Itinerary, Plan } from './itinerary';
import type { Coordinates, Trip } from './trip';

const HOME: Coordinates = { longitude: 2.3499, latitude: 48.853 };
const LUNE: Coordinates = { longitude: 2.36, latitude: 48.86 };
const GARE: Coordinates = { longitude: 2.3734, latitude: 48.8443 };

const TO_LUNE: Trip = { from: { kind: 'point', name: 'Maison', at: HOME }, to: { kind: 'point', name: 'Lune', at: LUNE } };

const THROUGH_GARE: Trip = { ...TO_LUNE, via: { kind: 'point', name: 'Gare', at: GARE } };

type Answer = 'found' | 'none' | 'down';

const MINUTES: Readonly<Record<Mode, number>> = { walk: 60, bike: 15, transit: 20, car: 10 };

const routeBy = (mode: Mode, from: Coordinates, to: Coordinates, at: Date): Itinerary => ({
  departure: at,
  arrival: new Date(at.getTime() + MINUTES[mode] * 60_000),
  distance: 0,
  legs: [{ mode, path: [from, to] }]
});

const answering =
  (answers: (mode: Mode, rental: boolean) => Answer, asked: Mode[] = []): Plan =>
  (from, to, mode, { at, rental }): Observable<readonly Itinerary[]> => {
    asked.push(mode);
    const answer = answers(mode, rental === true);
    if (answer === 'down') {
      return throwError(() => new Error('down'));
    }
    return of(answer === 'none' ? [] : [routeBy(mode, from, to, at)]);
  };

const only =
  (failing: Mode, answer: Answer) =>
  (mode: Mode): Answer =>
    mode === failing ? answer : 'found';

type Asking = {
  readonly plan: Plan;
  readonly trip?: Trip;
  readonly retries?: Observable<Mode>;
  readonly bike?: Bike;
};

const watched = ({ plan, trip = TO_LUNE, retries = NEVER, bike }: Asking): readonly Directions[] => {
  const seen: Directions[] = [];
  findRoute({
    locate: () => NEVER,
    plan,
    keptMode: () => of('transit'),
    keptBike: () => of(bike),
    now: () => new Date(0)
  })({
    trips: of({ trip, mode: undefined }),
    retries,
    guides: NEVER,
    passes: NEVER,
    deviations: NEVER,
    reroutes: NEVER,
    ...{ ends: NEVER, swaps: NEVER, modes: NEVER, bikes: NEVER, names: NEVER, ranks: NEVER, details: NEVER },
    ...{ departures: NEVER, steps: NEVER, lineKinds: NEVER, times: NEVER, stopRemovals: NEVER }
  }).subscribe((shown) => {
    seen.push(shown);
  });
  return seen;
};

const shownOf = (asking: Asking): Directions | undefined => watched(asking).at(-1);

describe('find a route by a mode the service finds no route for', () => {
  it('says the mode has no route', () => {
    expect(shownOf({ plan: answering(only('transit', 'none')) })).toMatchObject({ unrouted: { transit: 'none' } });
  });

  it('gives the mode no route', () => {
    expect(shownOf({ plan: answering(only('transit', 'none')) })).not.toHaveProperty('routes.transit');
  });

  it('keeps the routes of the other modes', () => {
    expect(shownOf({ plan: answering(only('transit', 'none')) })).toHaveProperty('routes.walk');
  });

  it('says a trip through a stop has no route', () => {
    const shown = shownOf({ plan: answering(only('transit', 'none')), trip: THROUGH_GARE });
    expect(shown).toMatchObject({ unrouted: { transit: 'none' } });
  });

  it('says nothing of a mode without route when every mode has one', () => {
    expect(shownOf({ plan: answering(() => 'found') })).not.toHaveProperty('unrouted');
  });
});

describe('find a route by a mode the service does not answer for', () => {
  it('says the service did not answer', () => {
    expect(shownOf({ plan: answering(only('car', 'down')) })).toMatchObject({ unrouted: { car: 'down' } });
  });

  it('keeps the routes of the other modes', () => {
    expect(shownOf({ plan: answering(only('car', 'down')) })).toHaveProperty('routes.bike');
  });

  it('asks the mode again', () => {
    const answers: Answer[] = ['down', 'found'];
    const retries = new Subject<Mode>();
    const seen = watched({ plan: answering((mode) => (mode === 'car' ? (answers.shift() ?? 'down') : 'found')), retries });
    retries.next('car');
    expect(seen.at(-1)).toHaveProperty('routes.car');
  });

  it('asks the mode asked again, and no other', () => {
    const asked: Mode[] = [];
    const retries = new Subject<Mode>();
    shownOf({ plan: answering(only('car', 'down'), asked), retries });
    retries.next('car');
    expect(asked).toEqual(['walk', 'bike', 'transit', 'car', 'car']);
  });
});

describe('find a route by a Vélib’ the service does not answer for', () => {
  it('rides the visitor’s own bike when the Vélib’ does not answer', () => {
    const plan = answering((_, rental) => (rental ? 'down' : 'found'));
    expect(shownOf({ plan, bike: 'shared' })).toMatchObject({ withoutRental: 'down' });
  });

  it('rides the visitor’s own bike when the service finds no Vélib’ route', () => {
    const plan = answering((_, rental) => (rental ? 'none' : 'found'));
    expect(shownOf({ plan, bike: 'shared' })).toMatchObject({ withoutRental: 'useless' });
  });

  it('says the bike did not answer when the visitor’s own bike does not answer either', () => {
    const plan = answering((mode) => (mode === 'bike' ? 'down' : 'found'));
    expect(shownOf({ plan, bike: 'shared' })).toMatchObject({ unrouted: { bike: 'down' } });
  });
});
