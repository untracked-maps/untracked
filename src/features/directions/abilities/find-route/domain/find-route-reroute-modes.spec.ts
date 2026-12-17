import { NEVER, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute } from './find-route';
import type { Guidance } from './guidance';
import type { Itinerary, Leg, PlanQuery, Rental, Step } from './itinerary';
import { LINE_KINDS } from './line-kinds';
import type { Coordinates } from './trip';

const HERE: Coordinates = { longitude: 2.35, latitude: 48.85 };
const TAKEN: Coordinates = { longitude: 2.352, latitude: 48.852 };
const DROPPED: Coordinates = { longitude: 2.358, latitude: 48.858 };
const LUNE: Coordinates = { longitude: 2.36, latitude: 48.86 };
const NOW = new Date('2026-12-07T14:00:00Z');
const LATER = new Date('2026-12-07T14:05:00Z');
const MINUTE = 60_000;

const STATION = { name: 'Lilas', vehiclesAvailable: 3 };
const RENTAL: Rental = { systemName: 'Vélib’', url: 'https://velib.test/', from: STATION, to: STATION };

type Asked = { readonly to: Coordinates; readonly mode: Mode; readonly query: PlanQuery };
type Guided = Partial<Extract<Guidance, { readonly kind: 'guided' }>>;
type Service = { readonly lines?: boolean; readonly walkLeft?: Leg };

const plus = (at: Date, minutes: number): Date => new Date(at.getTime() + minutes * MINUTE);
const timed = (at: Date, minutes: number, distance: number, legs: Itinerary['legs']): Itinerary =>
  ({ departure: at, arrival: plus(at, minutes), distance, legs }) as const;

const LINE = { kind: 'subway', name: '21', color: '000000', textColor: 'FFFFFF' } as const;
const RIDE = { line: LINE, from: 'Quai', to: 'Gare', headsign: 'Terminus', stops: [] } as const;
const ride = (at: Date): NonNullable<Leg['ride']> => ({ ...RIDE, departure: plus(at, 3), arrival: plus(at, 25) });
const transitOf = (from: Coordinates, at: Date, lines: boolean): Itinerary =>
  lines
    ? timed(at, 25, 2000, [
        { mode: 'walk', path: [from, HERE], distance: 200 },
        { mode: 'transit', path: [HERE, LUNE], ride: ride(at) }
      ])
    : timed(at, 15, 1100, [{ mode: 'walk', path: [from, LUNE] }]);

const turnAt = (turn: Step['turn'], distance: number, at: Coordinates): Step => ({ turn, distance, at });
const MEASURED: Leg = { mode: 'walk', path: [DROPPED, LUNE], duration: 120, distance: 150 };
const rentedTo = (walkLeft: Leg): Itinerary['legs'] => [
  { mode: 'walk', path: [HERE, TAKEN], distance: 160 },
  {
    mode: 'bike',
    path: [TAKEN, DROPPED],
    rental: RENTAL,
    steps: [turnAt('depart', 400, TAKEN), turnAt('left', 300, DROPPED)]
  },
  walkLeft
];

const bikeOf = (from: Coordinates, to: Coordinates, { at, rental }: PlanQuery, walkLeft: Leg): Itinerary =>
  rental === true ? timed(at, 10, 2000, rentedTo(walkLeft)) : timed(at, 6, 1500, [{ mode: 'bike', path: [from, to] }]);

const answerOf =
  (asked: Asked[], { lines = true, walkLeft = MEASURED }: Service) =>
  (from: Coordinates, to: Coordinates, mode: Mode, query: PlanQuery): readonly Itinerary[] => {
    asked.push({ to, mode, query });
    if (mode === 'transit') {
      return [transitOf(from, query.at, from === HERE || lines)];
    }
    return [mode === 'bike' ? bikeOf(from, to, query, walkLeft) : timed(query.at, 60, 4000, [{ mode, path: [from, to] }])];
  };

type Trial = Service & { readonly mode: Mode; readonly bike?: 'regular' | 'shared'; readonly step: number };

const inputsOf = () =>
  ({
    guides: new Subject<boolean>(),
    passes: new Subject<number>(),
    deviations: new Subject<void>(),
    reroutes: new Subject<void>()
  }) as const;

type Inputs = ReturnType<typeof inputsOf>;

type Tried = Inputs & { readonly asked: readonly Asked[]; readonly seen: readonly Directions[]; readonly clock: Date[] };

const guidedIn = ({ seen }: Pick<Tried, 'seen'>): Guided => {
  const last = seen.at(-1);
  return last?.kind === 'routed' && last.guidance?.kind === 'guided' ? last.guidance : {};
};

const watched = ({ mode, bike = 'regular', ...service }: Trial): Tried => {
  const asked: Asked[] = [];
  const seen: Directions[] = [];
  const clock = [NOW];
  const inputs = inputsOf();
  findRoute({
    now: () => clock.at(-1) ?? NOW,
    plan: (from, to, asking, query) => of(answerOf(asked, service)(from, to, asking, query)),
    keptMode: () => of(mode),
    keptBike: () => of(bike),
    locate: () => of({ kind: 'located', position: HERE })
  })({
    ...{ ...inputs, details: of(0), bikes: NEVER, times: NEVER, departures: NEVER, steps: NEVER, lineKinds: NEVER },
    trips: of({ trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: LUNE } }, mode: undefined }),
    ...{ ranks: NEVER, ends: NEVER, swaps: NEVER, modes: NEVER, names: NEVER, stopRemovals: NEVER, retries: NEVER }
  }).subscribe((one) => {
    seen.push(one);
  });
  return { ...inputs, asked, seen, clock };
};

const left = (trial: Trial): Tried => {
  const watching = watched(trial);
  watching.guides.next(true);
  watching.passes.next(trial.step);
  watching.deviations.next();
  return watching;
};

const rerouted = (trial: Trial): Tried => {
  const watching = left(trial);
  watching.clock.push(LATER);
  watching.reroutes.next();
  return watching;
};

const walkedInstead = (): Guided => {
  const watching = rerouted({ mode: 'transit', step: 0, lines: false });
  watching.reroutes.next();
  return guidedIn(watching);
};

const ridden = (service: Service = {}): Guided => guidedIn(rerouted({ ...service, mode: 'bike', bike: 'shared', step: 2 }));

const lastAsked = (trial: Trial): Asked | undefined => rerouted(trial).asked.at(-1);

describe('where the route can be left', () => {
  it('cannot be left again once left', () => {
    expect(guidedIn(left({ mode: 'transit', step: 0 })).leavable).toBe(false);
  });

  it('is not left where the line is boarded', () => {
    expect(guidedIn(left({ mode: 'transit', step: 1 })).off).toBeUndefined();
  });
});

describe('the new route of a transit route', () => {
  it('goes by the same kinds of lines', () => {
    expect(lastAsked({ mode: 'transit', step: 0 })?.query.transitModes).toEqual(LINE_KINDS);
  });

  it('is followed once found', () => {
    expect(guidedIn(rerouted({ mode: 'transit', step: 0 })).route?.legs[1]?.ride?.departure).toEqual(plus(LATER, 3));
  });

  it('says no line is of use when the service finds only a walk', () => {
    expect(guidedIn(rerouted({ mode: 'transit', step: 0, lines: false })).rerouting).toBe('useless');
  });

  it('guides the walk offered once the visitor walks instead', () => {
    expect(walkedInstead().route?.distance).toBe(1100);
  });

  it('starts the walk offered at its first step', () => {
    expect(walkedInstead().current).toBe(0);
  });

  it('arrives at the end of the walk offered, leaving now', () => {
    expect(walkedInstead().arrival).toEqual(plus(LATER, 15));
  });
});

describe('the new route of a Vélib’ route', () => {
  it('takes a Vélib’ before the station', () => {
    expect(lastAsked({ mode: 'bike', bike: 'shared', step: 0 })?.query.rental).toBe(true);
  });

  it('rides to the station where the Vélib’ is dropped', () => {
    expect(lastAsked({ mode: 'bike', bike: 'shared', step: 2 })?.to).toEqual(DROPPED);
  });

  it('resumes after the Vélib’ was taken', () => {
    expect(ridden().current).toBe(1);
  });

  it('keeps the Vélib’ on the ride, then walks the rest', () => {
    expect(ridden().route?.legs.map(({ rental }) => rental)).toEqual([RENTAL, undefined]);
  });

  it('adds the walk left after the drop', () => {
    expect(ridden().route?.distance).toBe(1650);
  });

  it('arrives after the ride and the walk left', () => {
    expect(ridden().arrival).toEqual(plus(LATER, 8));
  });

  it('arrives at the drop when the service does not measure the walk left', () => {
    expect(ridden({ walkLeft: { mode: 'walk', path: [DROPPED, LUNE] } }).arrival).toEqual(plus(LATER, 6));
  });

  it('walks after the drop', () => {
    expect(lastAsked({ mode: 'bike', bike: 'shared', step: 4 })?.mode).toBe('walk');
  });
});
