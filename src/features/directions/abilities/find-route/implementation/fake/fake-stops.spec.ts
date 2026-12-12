import { describe, expect, it } from 'vitest';
import type { Itinerary, Leg } from '../../domain/itinerary';
import { transitBetween } from './fake-transit';

const FROM = { longitude: 2.35, latitude: 48.85 };
const TO = { longitude: 2.38, latitude: 48.88 };
const AT = new Date('2026-12-07T14:00:00Z');

const routes = transitBetween(FROM, TO, { at: AT, arriveBy: false });

const hourOf = (date: Date): string => date.toISOString().slice(11, 16);

const callsOf = ({ ride }: Leg): readonly string[] =>
  ride === undefined
    ? []
    : [
        `${ride.from} ${hourOf(ride.departure)}`,
        ...ride.stops.map(({ name, arrival }) => `${name} ${hourOf(arrival)}`),
        `${ride.to} ${hourOf(ride.arrival)}`
      ];

const stopsOf = (route: Itinerary | undefined): readonly string[] => route?.legs.flatMap(callsOf) ?? [];

const walksOf = (route: Itinerary | undefined): readonly string[] =>
  route?.legs.flatMap(({ mode, duration, distance }) => (mode === 'walk' ? [`${duration} s ${distance ?? '?'} m`] : [])) ?? [];

describe('the fake stops', () => {
  it('pass a metro stop every two minutes, from the stop boarded to the stop left', () => {
    expect(stopsOf(routes[0])).toEqual([
      'Cité Lumière 14:10',
      'Porte des Glycines 14:12',
      'Bois des Frênes 14:14',
      'Parvis des Érables 14:16',
      'Pré aux Noisetiers 14:18'
    ]);
  });

  it('pass a bus stop every two minutes', () => {
    expect(stopsOf(routes[6])).toHaveLength(9);
  });

  it('pass a train stop every four minutes, at one stop at least', () => {
    expect(stopsOf(routes[12])).toEqual(['Mail des Sorbiers 14:16', 'Gare des Charmes 14:21']);
  });

  it('board the second line at another stop than the one left', () => {
    expect(stopsOf(routes[3])).toEqual([
      'Jardin des Cerisiers 14:10',
      'Mail des Cormiers 14:12',
      'Place des Bouleaux 14:14',
      'Allée des Mélèzes 14:16',
      'Square des Aulnes 14:18'
    ]);
  });

  it('keep their names for every departure of the same lines', () => {
    expect(routes.slice(0, 3).map((route) => stopsOf(route)[0]?.slice(0, -6))).toEqual([
      'Cité Lumière',
      'Cité Lumière',
      'Cité Lumière'
    ]);
  });
});

describe('the fake walks', () => {
  it('last and measure the way to the first stop and from the last one', () => {
    expect(walksOf(routes[0])).toEqual(['540 s 732 m', '840 s 1112 m']);
  });

  it('take two minutes to change lines, without a length', () => {
    expect(walksOf(routes[3])).toEqual(['540 s 732 m', '120 s ? m', '840 s 1112 m']);
  });
});
