import { from, NEVER, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Directions, findRoute, type NamedPoint, type TripAsked } from './find-route';
import type { Itineraries, Itinerary, Plan, PlanTime } from './itinerary';
import type { Coordinates, Endpoint } from './trip';

const AT_HOME: Coordinates = { longitude: 2.3499, latitude: 48.853 };
const LUNE: Coordinates = { longitude: 2.36, latitude: 48.86 };
const GARE: Coordinates = { longitude: 2.3734, latitude: 48.8443 };
const NOW = new Date('2026-12-07T14:00:00Z');
const LATER = new Date('2026-12-07T15:00:00Z');
const MINUTE = 60_000;
const LUNE_END: Endpoint = { kind: 'point', name: 'Lune', at: LUNE };
const GARE_END: Endpoint = { kind: 'point', name: 'Gare', at: GARE };

type Asked = { readonly from: Coordinates; readonly to: Coordinates; readonly time: PlanTime };

const tenMinutes = (start: Coordinates, end: Coordinates, { at, arriveBy }: PlanTime): Itinerary => {
  const departure = arriveBy ? at.getTime() - 10 * MINUTE : at.getTime();
  return {
    departure: new Date(departure),
    arrival: new Date(departure + 10 * MINUTE),
    distance: 100,
    legs: [{ mode: 'walk', path: [start, end] }]
  };
};

const walking =
  (asked: Asked[]): Plan =>
  (start, end, mode, time): Observable<Itineraries> => {
    if (mode === 'walk') {
      asked.push({ from: start, to: end, time });
    }
    return of([tenMinutes(start, end, time)]);
  };

type Options = {
  readonly asked?: TripAsked;
  readonly plan?: Plan;
  readonly position?: Observable<{ kind: 'located'; position: Coordinates } | { kind: 'timeout' }>;
  readonly stopRemovals?: Observable<unknown>;
  readonly names?: Observable<NamedPoint>;
};

const viaGare: TripAsked = { trip: { from: { kind: 'position' }, via: GARE_END, to: LUNE_END }, mode: undefined };

const shownOf = ({
  asked = viaGare,
  plan = walking([]),
  position,
  stopRemovals = NEVER,
  names = NEVER
}: Options): Directions | undefined => {
  const seen: Directions[] = [];
  findRoute({
    locate: () => position ?? of({ kind: 'located', position: AT_HOME }),
    plan,
    keptMode: () => of(undefined),
    now: () => NOW
  })({ trips: of(asked), ends: NEVER, swaps: NEVER, modes: NEVER, names, ranks: NEVER, times: NEVER, stopRemovals }).subscribe(
    (one) => {
      seen.push(one);
    }
  );
  return seen.at(-1);
};

const walkOf = (shown: Directions | undefined): Itinerary | undefined =>
  shown?.kind === 'routed' ? shown.routes.walk : undefined;

const askedFor = (options: Options = {}): readonly Asked[] => {
  const asked: Asked[] = [];
  shownOf({ ...options, plan: walking(asked) });
  return asked;
};

describe('find a route through a stop', () => {
  it('goes to the stop, then from the stop to the destination', () => {
    expect(walkOf(shownOf({}))?.legs.map(({ path }) => path)).toEqual([
      [AT_HOME, GARE],
      [GARE, LUNE]
    ]);
  });

  it('leaves the stop as soon as it reaches it', () => {
    expect(askedFor().map(({ time }) => time)).toEqual([
      { at: NOW, arriveBy: false },
      { at: new Date(NOW.getTime() + 10 * MINUTE), arriveBy: false }
    ]);
  });

  it('plans the last leg first to arrive at the time chosen', () => {
    const asked = { trip: { ...viaGare.trip, when: { kind: 'arrive', at: LATER } }, mode: undefined } as const;
    expect(askedFor({ asked }).map(({ time }) => time)).toEqual([
      { at: LATER, arriveBy: true },
      { at: new Date(LATER.getTime() - 10 * MINUTE), arriveBy: true }
    ]);
  });

  it('takes the time of both legs', () => {
    const walk = walkOf(shownOf({}));
    expect(walk === undefined ? undefined : walk.arrival.getTime() - walk.departure.getTime()).toBe(20 * MINUTE);
  });

  it('adds the lengths of both legs', () => {
    expect(walkOf(shownOf({}))?.distance).toBe(200);
  });

  it('marks where and when the route goes on after the stop', () => {
    expect(walkOf(shownOf({}))?.stop).toEqual({ at: GARE, after: 1, resumes: new Date(NOW.getTime() + 10 * MINUTE) });
  });

  it('counts every leg before the stop', () => {
    const plan: Plan = (start, end, mode, time) => {
      const one = tenMinutes(start, end, time);
      return of([{ ...one, legs: [one.legs[0], { mode, path: [end, end] }] }]);
    };
    expect(walkOf(shownOf({ plan }))?.stop?.after).toBe(2);
  });

  it('keeps the first answer of each leg', () => {
    const plan: Plan = (start, end, mode, time) => {
      const one: Itinerary = { ...tenMinutes(start, end, time), legs: [{ mode, path: [start, end] }] };
      return from([[one], [{ ...one, distance: 1 }]] as const);
    };
    expect(walkOf(shownOf({ plan }))?.distance).toBe(200);
  });

  it('offers no other route', () => {
    const plan: Plan = (start, end, mode, time) => {
      const one: Itinerary = { ...tenMinutes(start, end, time), legs: [{ mode, path: [start, end] }] };
      return of([one, one]);
    };
    expect(shownOf({ plan })).toMatchObject({ others: [], fastest: false });
  });
});

describe('find a route through a stop at the position of the visitor', () => {
  const viaHome: TripAsked = { trip: { from: GARE_END, via: { kind: 'position' }, to: LUNE_END }, mode: undefined };

  it('stops at the position of the visitor', () => {
    expect(walkOf(shownOf({ asked: viaHome }))?.stop?.at).toEqual(AT_HOME);
  });

  it('says it is computing while the position is on its way', () => {
    expect(shownOf({ asked: viaHome, position: NEVER })?.kind).toBe('locating');
  });

  it('asks for the stop when the position is lost', () => {
    const shown = shownOf({ asked: viaHome, position: of({ kind: 'timeout' }) });
    expect(shown?.kind === 'start-needed' ? shown.field : undefined).toBe('via');
  });
});

describe('change the stop of a route', () => {
  it('goes straight once the stop is removed', () => {
    expect(walkOf(shownOf({ stopRemovals: of(1) }))?.legs.map(({ path }) => path)).toEqual([[AT_HOME, LUNE]]);
  });

  it('names the stop once its address arrives', () => {
    const shown = shownOf({ names: of({ name: '12 Rue de Tolbiac', at: GARE }) });
    expect(shown?.kind === 'closed' ? undefined : shown?.trip.via).toEqual({ ...GARE_END, name: '12 Rue de Tolbiac' });
  });

  it('adds no stop when it names a trip without one', () => {
    const asked: TripAsked = { trip: { from: { kind: 'position' }, to: LUNE_END }, mode: undefined };
    const shown = shownOf({ asked, names: of({ name: '12 Rue de Tolbiac', at: GARE }) });
    expect(shown?.kind === 'closed' ? undefined : shown?.trip).not.toHaveProperty('via');
  });
});
