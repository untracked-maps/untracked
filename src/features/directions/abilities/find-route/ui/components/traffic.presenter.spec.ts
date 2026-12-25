import { describe, expect, it } from 'vitest';
import type { Mode } from '../../../../domain/mode';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Traffic } from '../../domain/itinerary';
import { type TrafficWords, trafficOf } from './traffic.presenter';

const WORDS: TrafficWords = {
  usual: (level, day, hour) => `${level}, ${day}, ${hour}`,
  freeFlow: () => 'free flow',
  levels: {
    light: () => 'light',
    moderate: () => 'moderate',
    heavy: () => 'heavy',
    severe: () => 'severe'
  }
};

const HOUR = new Date('2026-12-11T17:00:00Z');

const PLACE = { locale: 'fr', timeZone: 'Europe/Paris' };

const route = (traffic?: Traffic): Itinerary => ({
  departure: HOUR,
  arrival: HOUR,
  distance: 3000,
  legs: [
    {
      mode: 'car',
      path: [
        { longitude: 2.35, latitude: 48.85 },
        { longitude: 2.36, latitude: 48.86 }
      ]
    }
  ],
  ...(traffic === undefined ? {} : { traffic })
});

const driving = (car: Itinerary, mode: Mode = 'car'): Directions => ({
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  mode,
  trip: {
    from: { kind: 'position' },
    to: { kind: 'point', name: 'Boulangerie Lune', at: { longitude: 2.36, latitude: 48.86 } }
  },
  routes: { car },
  fastest: false,
  others: []
});

const spaced = (text: string | undefined): string | undefined => text?.replaceAll(/\s/gu, ' ');

describe('the traffic of the route shown', () => {
  it('tells the usual traffic, its day and its hour in the time of the zone', () => {
    const usual = route({ kind: 'usual', level: 'heavy', hour: HOUR });
    expect(spaced(trafficOf(driving(usual), WORDS, PLACE))).toBe('heavy, vendredi, 18 h');
  });

  it('tells an hour of the morning without a leading zero', () => {
    const early = route({ kind: 'usual', level: 'light', hour: new Date('2026-12-13T03:00:00Z') });
    expect(spaced(trafficOf(driving(early), WORDS, PLACE))).toBe('light, dimanche, 4 h');
  });

  it('tells midnight as a zero', () => {
    const midnight = route({ kind: 'usual', level: 'light', hour: new Date('2026-12-13T23:00:00Z') });
    expect(spaced(trafficOf(driving(midnight), WORDS, PLACE))).toBe('light, lundi, 0 h');
  });

  it('says the route was estimated on free-flowing roads', () => {
    expect(trafficOf(driving(route({ kind: 'free-flow' })), WORDS, PLACE)).toBe('free flow');
  });

  it('says nothing when the service says nothing of the traffic', () => {
    expect(trafficOf(driving(route()), WORDS, PLACE)).toBeUndefined();
  });

  it('says nothing of the traffic of a mode not shown', () => {
    const usual = route({ kind: 'usual', level: 'heavy', hour: HOUR });
    expect(trafficOf(driving(usual, 'walk'), WORDS, PLACE)).toBeUndefined();
  });

  it('says nothing while the directions are closed', () => {
    expect(trafficOf({ kind: 'closed' }, WORDS, PLACE)).toBeUndefined();
  });
});
