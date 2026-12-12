import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Leg, LineKind } from '../../domain/itinerary';
import type { Proposal } from '../../domain/transit-proposals';
import type { TripTime } from '../../domain/trip';
import { type ProposalWords, proposalsOf } from './transit-proposals.presenter';

const WORDS: ProposalWords = {
  minutes: (minutes) => `${minutes} min`,
  hours: (hours, minutes) => `${hours} h ${minutes}`,
  arrival: (time, distance) => `arrival ${time} ${distance}`,
  departure: (time, distance) => `departure ${time} ${distance}`,
  badges: {
    subway: (name) => `M ${name}`,
    rail: (name) => `RER ${name}`,
    tram: (name) => `T ${name}`,
    bus: (name) => `Bus ${name}`
  },
  spoken: {
    subway: (name) => `Metro ${name}`,
    rail: (name) => `RER ${name}`,
    tram: (name) => `Tram ${name}`,
    bus: (name) => `Bus ${name}`
  },
  card: (duration, start, end, lines) => `${duration}, ${start} to ${end}, ${lines}`,
  followedBy: (first, next) => `${first} then ${next}`,
  labels: { earliest: () => 'Earliest', fastest: () => 'Fastest', simplest: () => 'Simplest' },
  labelled: (label, card) => `${label}, ${card}`,
  priced: (card, price) => `${card}, ${price}`,
  span: (start, end) => `${start} → ${end}`,
  leavesIn: (station, minutes) => `${station}: in ${minutes} min`,
  leavesNow: (station) => `${station}: now`,
  leavesNowThen: (station, minutes) => `${station}: now, then in ${minutes} min`,
  passes: (station, times) => `${station}: ${times}`,
  train: (station, time, terminus) => `${station}: ${time}, towards ${terminus}`
};

const NOW = new Date('2026-12-07T13:00:00Z');
const MINUTE = 60_000;
const HERE = { longitude: 2.35, latitude: 48.85 };
const THERE = { longitude: 2.36, latitude: 48.86 };
const CLOCK = { locale: 'en-GB', timeZone: 'Europe/Paris', now: NOW };

const at = (minutes: number): Date => new Date(NOW.getTime() + minutes * MINUTE);

const rideOn = (kind: LineKind, name: string, leaves: number): Leg => ({
  mode: 'transit',
  path: [HERE, THERE],
  ride: { line: { kind, name, color: '7B3FA0', textColor: 'FFFFFF' }, from: 'Lilas', headsign: 'Val', departure: at(leaves) }
});

const routeOf = (leaves: number, ...rides: readonly Leg[]): Itinerary => ({
  departure: at(leaves),
  arrival: at(leaves + 22),
  distance: 3000,
  legs: [{ mode: 'walk', path: [HERE, THERE] }, ...rides, { mode: 'walk', path: [HERE, THERE] }]
});

const proposalOf = (rank: number, ...departures: readonly [Itinerary, ...Itinerary[]]): Proposal => ({
  rank,
  route: departures[0],
  departures
});

const METRO = proposalOf(0, routeOf(1, rideOn('subway', '21', 4)), routeOf(4, rideOn('subway', '21', 7)));

const directionsOf = (proposals: readonly Proposal[], chosen: Itinerary = METRO.route, when?: TripTime): Directions => ({
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: THERE }, ...(when === undefined ? {} : { when }) },
  mode: 'transit',
  routes: { transit: chosen },
  fastest: false,
  others: [],
  proposals
});

const cardsOf = (proposals: readonly Proposal[], chosen?: Itinerary, when?: TripTime): ReturnType<typeof proposalsOf> =>
  proposalsOf(directionsOf(proposals, chosen, when), WORDS, CLOCK);

const departuresOf = (...departures: readonly [Itinerary, ...Itinerary[]]): string | undefined =>
  cardsOf([proposalOf(0, ...departures)])[0]?.departures;

const withoutProposals = (directions: Directions): Directions => {
  if (directions.kind !== 'routed') {
    return directions;
  }
  const { proposals: _, ...routed } = directions;
  return routed;
};

describe('the cards of the proposals by transit', () => {
  it('have none while the directions are closed', () => {
    expect(proposalsOf({ kind: 'closed' }, WORDS, CLOCK)).toEqual([]);
  });

  it('have none without a proposal', () => {
    expect(proposalsOf(withoutProposals(directionsOf([])), WORDS, CLOCK)).toEqual([]);
  });

  it('chain the walks and the lines, in the colours of each line', () => {
    expect(cardsOf([METRO])[0]?.chain).toEqual([
      { kind: 'walk' },
      { kind: 'line', text: 'M 21', spoken: 'Metro 21', background: '#7B3FA0', color: '#FFFFFF' },
      { kind: 'walk' }
    ]);
  });

  it('leave out of the chain a ride without a line', () => {
    expect(cardsOf([proposalOf(0, { ...routeOf(1), legs: [{ mode: 'transit', path: [HERE, THERE] }] })])[0]?.chain).toEqual([]);
  });

  it('give the duration and the times of the route', () => {
    expect(cardsOf([METRO]).map(({ duration, times }) => `${duration} ${times}`)).toEqual(['22 min 14:01 → 14:23']);
  });

  it('tell which proposal is chosen', () => {
    const bus = proposalOf(1, routeOf(3, rideOn('bus', '990', 6)));
    expect(cardsOf([METRO, bus], bus.route).map(({ rank, chosen }) => [rank, chosen])).toEqual([
      [0, false],
      [1, true]
    ]);
  });

  it('read the lines one after the other', () => {
    expect(cardsOf([proposalOf(0, routeOf(1, rideOn('subway', '21', 4), rideOn('tram', '21', 12)))])[0]?.label).toBe(
      '22 min, 14:01 to 14:23, Metro 21 then Tram 21'
    );
  });

  it('show the label of a proposal', () => {
    expect(cardsOf([{ ...METRO, label: 'simplest' }])[0]?.badge).toBe('Simplest');
  });

  it('show no label on a proposal without one', () => {
    expect(cardsOf([METRO])[0]?.badge).toBe('');
  });

  it('read the label first', () => {
    expect(cardsOf([{ ...METRO, label: 'earliest' }])[0]?.label).toBe('Earliest, 22 min, 14:01 to 14:23, Metro 21');
  });
});

describe('the price of a proposal by transit', () => {
  it('show the price the service gives', () => {
    expect(cardsOf([{ ...METRO, route: { ...METRO.route, fare: { amount: 2.55, currency: 'EUR' } } }])[0]?.price).toBe('€2.55');
  });

  it('show no price when the service gives none', () => {
    expect(cardsOf([METRO])[0]?.price).toBe('');
  });

  it('read the price last', () => {
    expect(cardsOf([{ ...METRO, route: { ...METRO.route, fare: { amount: 2.55, currency: 'EUR' } } }])[0]?.label).toBe(
      '22 min, 14:01 to 14:23, Metro 21, €2.55'
    );
  });
});

describe('the departures of a proposal by transit', () => {
  it('say in how many minutes to leave for each departure', () => {
    expect(departuresOf(routeOf(1, rideOn('subway', '21', 4)), routeOf(4), routeOf(7))).toBe('Lilas: in 1, 4 and 7 min');
  });

  it('say to leave now', () => {
    expect(departuresOf(routeOf(0, rideOn('bus', '990', 3)))).toBe('Lilas: now');
  });

  it('say to leave now, then in some minutes', () => {
    expect(departuresOf(routeOf(0, rideOn('bus', '990', 3)), routeOf(8))).toBe('Lilas: now, then in 8 min');
  });

  it('give the time and the terminus of a train', () => {
    expect(departuresOf(routeOf(1, rideOn('rail', 'F', 11)), routeOf(11, rideOn('rail', 'F', 21)))).toBe(
      'Lilas: 14:11, towards Val'
    );
  });

  it('give the times the line passes when the trip has a time', () => {
    expect(
      cardsOf(
        [proposalOf(0, routeOf(1, rideOn('tram', '21', 4), rideOn('bus', '990', 9)), routeOf(7, rideOn('tram', '21', 10)))],
        undefined,
        {
          kind: 'leave',
          at: at(60)
        }
      )[0]?.departures
    ).toBe('Lilas: 14:04 and 14:10');
  });

  it('say nothing of a route without a line', () => {
    expect(departuresOf(routeOf(1))).toBe('');
  });
});
