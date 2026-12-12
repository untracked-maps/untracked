import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import { LINE_KINDS } from '../../domain/line-kinds';
import type { Trip } from '../../domain/trip';
import type { Words } from './directions.presenter';
import { summaryOf } from './directions-summary.presenter';

const WORDS: Words = {
  minutes: (minutes) => `${minutes} min`,
  hours: (hours, minutes) => `${hours} h ${minutes}`,
  arrival: (time, distance) => `Arrivée ${time} · ${distance}`,
  departure: (time, distance) => `Départ ${time} · ${distance}`
};

const TRIP: Trip = {
  from: { kind: 'position' },
  to: { kind: 'point', name: 'Boulangerie Lune', at: { longitude: 2.36, latitude: 48.86 } }
};

const DEPARTURE = new Date('2026-12-07T13:14:00Z');

const SECONDS = 1000;

const routeOf = (seconds: number, distance: number): Itinerary => ({
  departure: DEPARTURE,
  arrival: new Date(DEPARTURE.getTime() + seconds * SECONDS),
  distance,
  legs: [
    {
      mode: 'walk',
      path: [TRIP.to.kind === 'point' ? TRIP.to.at : { longitude: 0, latitude: 0 }, { longitude: 2.37, latitude: 48.87 }]
    }
  ]
});

const walking = (route: Itinerary, fastest = false, trip: Trip = TRIP): Extract<Directions, { readonly kind: 'routed' }> => ({
  kind: 'routed',
  bike: 'regular',
  lineKinds: LINE_KINDS,
  mode: 'walk',
  trip,
  routes: { walk: route },
  fastest,
  others: []
});

const spaced = (text: string | undefined): string | undefined => text?.replaceAll(/\s/gu, ' ');

const summary = (
  seconds: number,
  distance: number
): { readonly duration: string | undefined; readonly arrival: string | undefined } => {
  const shown = summaryOf(walking(routeOf(seconds, distance)), WORDS, 'fr', 'Europe/Paris');
  return { duration: spaced(shown?.duration), arrival: spaced(shown?.arrival) };
};

const durationOf = (seconds: number): string | undefined => summary(seconds, 0).duration;

const lengthOf = (distance: number): string | undefined => summary(0, distance).arrival?.split(' · ')[1];

describe('the summary of the route shown', () => {
  it('gives its duration, its arrival time and its length', () => {
    expect(summary(18 * 60 + 20, 2400)).toEqual({ duration: '18 min', arrival: 'Arrivée 14:32 · 2,4 km' });
  });

  it('says when the route shown is the fastest', () => {
    expect(summaryOf(walking(routeOf(60, 100), true), WORDS, 'fr', 'Europe/Paris')?.fastest).toBe(true);
  });

  it('does not say a route is the fastest when it is not', () => {
    expect(summaryOf(walking(routeOf(60, 100)), WORDS, 'fr', 'Europe/Paris')?.fastest).toBe(false);
  });

  it('gives the label of the transit proposal chosen', () => {
    const route = routeOf(60, 100);
    const transit: Directions = {
      ...walking(route),
      mode: 'transit',
      routes: { transit: route },
      proposals: [
        { rank: 0, route: routeOf(60, 100), departures: [route] },
        { rank: 1, route, departures: [route], label: 'simplest' }
      ]
    };
    expect(summaryOf(transit, WORDS, 'fr', 'Europe/Paris')?.label).toBe('simplest');
  });

  it('gives the price of the route the service gives', () => {
    const priced = { ...routeOf(60, 100), fare: { amount: 2.55, currency: 'EUR' } };
    expect(spaced(summaryOf(walking(priced), WORDS, 'fr', 'Europe/Paris')?.price)).toBe('2,55 €');
  });

  it('gives no price to a route the service gives none', () => {
    expect(summaryOf(walking(routeOf(60, 100)), WORDS, 'fr', 'Europe/Paris')?.price).toBe('');
  });

  it('gives no label to a route without proposals', () => {
    expect(summaryOf(walking(routeOf(60, 100)), WORDS, 'fr', 'Europe/Paris')?.label).toBeUndefined();
  });

  it('is absent while the route is not computed', () => {
    expect(summaryOf({ kind: 'locating', mode: 'walk', trip: TRIP }, WORDS, 'fr', 'Europe/Paris')).toBeUndefined();
  });

  it('is absent while the route of the mode chosen is not computed', () => {
    expect(
      summaryOf(
        {
          kind: 'routed',
          bike: 'regular',
          lineKinds: ['bus'],
          mode: 'car',
          trip: TRIP,
          routes: {},
          fastest: false,
          others: []
        },
        WORDS,
        'fr',
        'Europe/Paris'
      )
    ).toBeUndefined();
  });
});

describe('the duration of a route', () => {
  it('rounds to the nearest minute', () => {
    expect(durationOf(18 * 60 + 25)).toBe('18 min');
  });

  it('takes at least one minute', () => {
    expect(durationOf(10)).toBe('1 min');
  });

  it('counts in hours from sixty minutes', () => {
    expect(durationOf(60 * 60)).toBe('1 h 00');
  });

  it('writes the minutes beyond the hours with two digits', () => {
    expect(durationOf(65 * 60)).toBe('1 h 05');
  });

  it('counts whole hours', () => {
    expect(durationOf(119 * 60)).toBe('1 h 59');
  });
});

describe('the length of a route', () => {
  it('is in metres rounded to ten under 950 m', () => {
    expect(lengthOf(344)).toBe('340 m');
  });

  it('is in kilometres with one decimal from 950 m', () => {
    expect(lengthOf(950)).toBe('1,0 km');
  });

  it('rounds the kilometres to one decimal', () => {
    expect(lengthOf(1180)).toBe('1,2 km');
  });

  it('is in whole kilometres from 9.5 km', () => {
    expect(lengthOf(9500)).toBe('10 km');
  });

  it('rounds to the nearest kilometre', () => {
    expect(lengthOf(12_400)).toBe('12 km');
  });

  it('gives the time to leave of a route asked to arrive at a time', () => {
    const arriving = walking(routeOf(60, 100), false, { ...TRIP, when: { kind: 'arrive', at: DEPARTURE } });
    expect(spaced(summaryOf(arriving, WORDS, 'fr', 'Europe/Paris')?.arrival)).toBe('Départ 14:14 · 100 m');
  });

  it('gives the times in the time zone of the city', () => {
    expect(spaced(summaryOf(walking(routeOf(60, 100)), WORDS, 'fr', 'America/New_York')?.arrival)).toBe(
      'Arrivée 08:15 · 100 m'
    );
  });
});
