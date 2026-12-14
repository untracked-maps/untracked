import { describe, expect, it } from 'vitest';
import type { Itinerary, Leg } from '../../domain/itinerary';
import { type BadgeWords, chainOf } from './line-badges.presenter';

const said =
  (word: string) =>
  (name: string): string =>
    `${word} ${name}`;

const WORDS: BadgeWords = {
  badges: { subway: said('M'), rail: said('RER'), tram: said('T'), bus: said('Bus') },
  spoken: { subway: said('Metro'), rail: said('Train'), tram: said('Tram'), bus: said('Bus') }
};

const A = { longitude: 2.3, latitude: 48.8 };
const B = { longitude: 2.4, latitude: 48.9 };
const NOON = new Date('2026-12-09T11:00:00Z');

const walk: Leg = { mode: 'walk', path: [A, B] };

const metro: Leg = {
  mode: 'transit',
  path: [A, B],
  ride: {
    line: { kind: 'subway', name: '22', color: '00796B', textColor: 'FFFFFF' },
    from: 'Point',
    to: 'Bois',
    headsign: 'Bois',
    departure: NOON,
    arrival: NOON,
    stops: []
  }
};

const routeOf = (...legs: readonly [Leg, ...Leg[]]): Itinerary => ({ departure: NOON, arrival: NOON, distance: 900, legs });

describe('the chain of a route by transit', () => {
  it('links the walks and the lines, in the colours of each line', () => {
    expect(chainOf(routeOf(walk, metro, walk), WORDS)).toEqual([
      { kind: 'walk' },
      { kind: 'line', text: 'M 22', spoken: 'Metro 22', background: '#00796B', color: '#FFFFFF' },
      { kind: 'walk' }
    ]);
  });

  it('leaves out the walk of a transfer', () => {
    expect(chainOf(routeOf(walk, metro, walk, metro, walk), WORDS).map(({ kind }) => kind)).toEqual([
      'walk',
      'line',
      'line',
      'walk'
    ]);
  });

  it('leaves out a ride without a line', () => {
    expect(chainOf(routeOf({ mode: 'transit', path: [A, B] }), WORDS)).toEqual([]);
  });

  it('marks the line interrupted', () => {
    const line = metro.ride?.line ?? { kind: 'bus', name: '', color: '', textColor: '' };
    expect(chainOf(routeOf(metro), WORDS, { line, level: 'interrupted' })).toMatchObject([{ alert: 'interrupted' }]);
  });

  it('marks a line with a stop not served as disrupted', () => {
    const line = metro.ride?.line ?? { kind: 'bus', name: '', color: '', textColor: '' };
    expect(chainOf(routeOf(metro), WORDS, { line, level: 'not-served', stop: 'Bois' })).toMatchObject([{ alert: 'disrupted' }]);
  });

  it('marks no other line', () => {
    const line = { kind: 'subway', name: '22', color: '00796B', textColor: 'FFFFFF' } as const;
    expect(chainOf(routeOf(metro), WORDS, { line, level: 'interrupted' })).toEqual([
      { kind: 'line', text: 'M 22', spoken: 'Metro 22', background: '#00796B', color: '#FFFFFF' }
    ]);
  });
});
