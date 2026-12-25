import { describe, expect, it } from 'vitest';
import type { Itinerary, Leg } from '../../domain/itinerary';
import type { TripTime } from '../../domain/trip';
import { summaryOf } from './directions-summary.presenter';

const LUNE = { longitude: 2.36, latitude: 48.86 };

const NOON = new Date('2026-12-07T11:00:00Z');

const later = (minutes: number, seconds: number): Date => new Date(NOON.getTime() + (minutes * 60 + seconds) * 1000);

const WALK: Leg = { mode: 'walk', path: [LUNE, LUNE] };

const RIDE: Leg = {
  mode: 'transit',
  path: [LUNE, LUNE],
  ride: {
    line: { kind: 'subway', name: '21', color: '7B3FA0', textColor: 'FFFFFF' },
    from: 'Les Tilleuls',
    to: 'Cité Lumière',
    headsign: 'Vallée Haute',
    departure: NOON,
    arrival: NOON,
    stops: []
  }
};

const timesOf = (times: Pick<Itinerary, 'departure' | 'arrival'>, leg: Leg = WALK, when?: TripTime): string | undefined => {
  const shown = summaryOf(
    {
      kind: 'routed',
      bike: 'regular',
      lineKinds: [],
      mode: 'walk',
      trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: LUNE }, ...(when && { when }) },
      routes: { walk: { ...times, distance: 0, legs: [leg] } },
      fastest: false,
      others: []
    },
    {
      minutes: (minutes) => `${minutes} min`,
      hours: (hours, minutes) => `${hours} h ${minutes}`,
      arrival: (time) => `arrivée ${time}`,
      departure: (time) => `départ ${time}`
    },
    'fr',
    'Europe/Paris'
  );
  return shown && `${shown.duration}, ${shown.arrival}`;
};

describe('the times of the route shown', () => {
  it('give an arrival that is the departure plus the duration shown', () => {
    expect(timesOf({ departure: NOON, arrival: later(18, 40) })).toBe('19 min, arrivée 12:19');
  });

  it('give a departure that is the arrival asked minus the duration shown', () => {
    expect(timesOf({ departure: later(1, 40), arrival: later(20, 0) }, WALK, { kind: 'arrive', at: later(20, 0) })).toBe(
      '18 min, départ 12:02'
    );
  });

  it('are those of the timetable in transit', () => {
    expect(timesOf({ departure: NOON, arrival: later(18, 40) }, RIDE)).toBe('19 min, arrivée 12:18');
  });
});
