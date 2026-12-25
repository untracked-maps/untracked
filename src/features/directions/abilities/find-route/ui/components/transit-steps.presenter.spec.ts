import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Leg, Ride } from '../../domain/itinerary';
import type { Trip } from '../../domain/trip';
import { stepWords } from './detail-words.presenter';
import { proposalWords } from './proposal-words.presenter';
import { type StepWords, transitStepsOf } from './transit-steps.presenter';

const named =
  (word: string) =>
  (name: string): string =>
    `${word} ${name}`;

const WORDS: StepWords = {
  alerts: proposalWords.alerts,
  stations: stepWords.stations,
  closed: () => 'shut',
  minutes: (minutes) => `${minutes} min`,
  hours: (hours, minutes) => `${hours} h ${minutes}`,
  badges: { subway: named('M'), rail: named('RER'), tram: named('T'), bus: named('Bus') },
  spoken: { subway: named('Metro'), rail: named('RER'), tram: named('Tram'), bus: named('Bus') },
  walkTo: named('walk to'),
  transferTo: named('change at'),
  ride: (line, terminus, station) => `${line} to ${terminus} from ${station}`,
  stops: (count, duration) => `${count} stops in ${duration}`,
  alight: named('off at'),
  stopAt: named('stop at'),
  resumesAt: named('again at'),
  arrivalAt: named('arrive at'),
  position: () => 'here'
};

const CLOCK = { locale: 'en-GB', timeZone: 'Europe/Paris' };
const A = { longitude: 2.35, latitude: 48.85 };
const B = { longitude: 2.36, latitude: 48.86 };
const ELEVEN = new Date('2026-12-08T10:00:00Z');

const at = (minutes: number): Date => new Date(ELEVEN.getTime() + minutes * 60_000);

const walking = (duration?: number, distance?: number): Leg => ({
  mode: 'walk',
  path: [A, B],
  ...(duration === undefined ? {} : { duration }),
  ...(distance === undefined ? {} : { distance })
});

type Riding = {
  readonly name: string;
  readonly from: string;
  readonly to: string;
  readonly leaves: number;
  readonly arrives: number;
};

const riding = ({ name, from, to, leaves, arrives }: Riding, stops: Ride['stops'] = []): Leg => ({
  mode: 'transit',
  path: [A, B],
  ride: {
    line: { kind: 'subway', name, color: '7B3FA0', textColor: 'FFFFFF' },
    from,
    to,
    headsign: 'Val-Fleuri',
    departure: at(leaves),
    arrival: at(arrives),
    stops
  }
});

const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: B } };

const routeOf = (legs: readonly [Leg, ...Leg[]], stop?: Itinerary['stop']): Itinerary => ({
  departure: at(16),
  arrival: at(33),
  distance: 3100,
  legs,
  ...(stop === undefined ? {} : { stop })
});

const PASSED = [{ name: 'Elm', arrival: at(21) }];

const TWO_LINES = routeOf([
  walking(180, 220),
  riding({ name: '21', from: 'Lilac', to: 'Oak', leaves: 19, arrives: 26 }, PASSED),
  walking(120),
  riding({ name: '22', from: 'Oak', to: 'Ash', leaves: 29, arrives: 32 }),
  walking(60, 90)
]);

const detailed = (route: Itinerary, trip: Trip = TRIP, detail = true): Directions => ({
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway'],
  trip,
  mode: 'transit',
  routes: { transit: route },
  fastest: false,
  others: [],
  proposals: [{ rank: 0, route, departures: [route] }],
  ...(detail ? { detail: true } : {})
});

const walkOrTimeOf = (step: Exclude<ReturnType<typeof transitStepsOf>[number], { readonly kind: 'stop' }>): string =>
  step.kind === 'walk' ? `${step.duration} ${step.distance}`.trim() : step.time;

const textsOf = (steps: ReturnType<typeof transitStepsOf>): readonly string[] =>
  steps.map((step) => `${step.text} | ${step.kind === 'stop' ? step.detail : walkOrTimeOf(step)}`);

describe('the steps of a transit route opened', () => {
  it('walk, ride, change, ride, get off and arrive, with their times', () => {
    expect(textsOf(transitStepsOf(detailed(TWO_LINES), WORDS, CLOCK))).toEqual([
      'walk to Lilac | 3 min 220 m',
      'Metro 21 to Val-Fleuri from Lilac | 11:19',
      'off at Oak | 11:26',
      'change at Oak | 2 min',
      'Metro 22 to Val-Fleuri from Oak | 11:29',
      'off at Ash | 11:32',
      'walk to Lune | 1 min 90 m',
      'arrive at Lune | 11:33'
    ]);
  });

  it('count the stops of a line, the one left included, and its minutes', () => {
    const [, ride] = transitStepsOf(detailed(TWO_LINES), WORDS, CLOCK);
    expect(ride?.kind === 'ride' ? ride.stops : '').toBe('2 stops in 7 min');
  });

  it('give the stops passed with their times', () => {
    const [, ride] = transitStepsOf(detailed(TWO_LINES), WORDS, CLOCK);
    expect(ride?.kind === 'ride' ? ride.passed : []).toEqual([{ name: 'Elm', time: '11:21', closed: '' }]);
  });

  it('mark the first line only as the first', () => {
    expect(
      transitStepsOf(detailed(TWO_LINES), WORDS, CLOCK).flatMap((step) => (step.kind === 'ride' ? [step.first] : []))
    ).toEqual([true, false]);
  });

  it('show the badge of each line', () => {
    const [, ride] = transitStepsOf(detailed(TWO_LINES), WORDS, CLOCK);
    expect(ride?.kind === 'ride' ? ride.badge.text : '').toBe('M 21');
  });
});

describe('the walks of a transit route opened', () => {
  it('leave out a walk shorter than thirty seconds', () => {
    const route = routeOf([
      walking(20, 10),
      riding({ name: '21', from: 'Lilac', to: 'Oak', leaves: 19, arrives: 26 }),
      walking(29)
    ]);
    expect(transitStepsOf(detailed(route), WORDS, CLOCK).map(({ kind }) => kind)).toEqual(['ride', 'alight', 'arrival']);
  });

  it('keep a walk of thirty seconds', () => {
    const route = routeOf([walking(30), riding({ name: '21', from: 'Lilac', to: 'Oak', leaves: 19, arrives: 26 })]);
    expect(textsOf(transitStepsOf(detailed(route), WORDS, CLOCK))[0]).toBe('walk to Lilac | 1 min');
  });

  it('tell the length alone of a walk of unknown duration', () => {
    const route = routeOf([walking(undefined, 400), riding({ name: '21', from: 'Lilac', to: 'Oak', leaves: 19, arrives: 26 })]);
    expect(textsOf(transitStepsOf(detailed(route), WORDS, CLOCK))[0]).toBe('walk to Lilac | 400 m');
  });
});

describe('the other steps of a transit route opened', () => {
  it('count a minute at least for a short ride', () => {
    const [ride] = transitStepsOf(
      detailed(routeOf([riding({ name: '21', from: 'Lilac', to: 'Oak', leaves: 19, arrives: 19 })])),
      WORDS,
      CLOCK
    );
    expect(ride?.kind === 'ride' ? ride.stops : '').toBe('1 stops in 1 min');
  });

  it('walk to the stop of the trip, then resume', () => {
    const route = routeOf([walking(300, 400), walking(300, 400)], { at: A, after: 1, resumes: at(40) });
    const trip: Trip = { ...TRIP, via: { kind: 'point', name: 'Post', at: A } };
    expect(textsOf(transitStepsOf(detailed(route, trip), WORDS, CLOCK))).toEqual([
      'walk to Post | 5 min 400 m',
      'stop at Post | again at 11:40',
      'walk to Lune | 5 min 400 m',
      'arrive at Lune | 11:33'
    ]);
  });

  it('name the position of the visitor as the destination', () => {
    const route = routeOf([walking(300, 400)]);
    const trip: Trip = { from: { kind: 'point', name: 'Lune', at: B }, to: { kind: 'position' } };
    expect(textsOf(transitStepsOf(detailed(route, trip), WORDS, CLOCK))[0]).toBe('walk to here | 5 min 400 m');
  });

  it('are none while no proposal is opened', () => {
    expect(transitStepsOf(detailed(TWO_LINES, TRIP, false), WORDS, CLOCK)).toEqual([]);
  });

  it('are none when the directions are closed', () => {
    expect(transitStepsOf({ kind: 'closed' }, WORDS, CLOCK)).toEqual([]);
  });
});
