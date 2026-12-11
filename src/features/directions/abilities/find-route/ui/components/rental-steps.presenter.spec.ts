import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Leg, Rental } from '../../domain/itinerary';
import { rentalOf } from './rental-steps.presenter';
import { rentalWords } from './route-words.presenter';

const START = { longitude: 2.35, latitude: 48.85 };
const STATION = { longitude: 2.351, latitude: 48.851 };
const OTHER_STATION = { longitude: 2.379, latitude: 48.879 };
const END = { longitude: 2.38, latitude: 48.88 };
const DEPARTURE = new Date('2026-12-09T13:00:00Z');

const RENTAL: Rental = {
  systemName: 'Vélib’',
  url: 'https://www.velib-metropole.fr/',
  from: { name: 'Square Durand', vehiclesAvailable: 6, electricAvailable: 2, docksAvailable: 3 },
  to: { name: 'Rue Martin', vehiclesAvailable: 1, electricAvailable: 0, docksAvailable: 12 }
};

const WALK: Leg = { mode: 'walk', path: [START, STATION], duration: 230 };
const RIDE: Leg = { mode: 'bike', path: [STATION, OTHER_STATION], duration: 1010, rental: RENTAL };
const LAST: Leg = { mode: 'walk', path: [OTHER_STATION, END], duration: 170 };

const routed = (legs: Itinerary['legs']): Directions => ({
  kind: 'routed',
  bike: 'shared',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  mode: 'bike',
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: END } },
  routes: { bike: { departure: DEPARTURE, arrival: new Date(DEPARTURE.getTime() + 24 * 60_000), distance: 5000, legs } },
  fastest: false,
  others: []
});

const withRide = (ride: Leg): Directions => routed([WALK, ride, LAST]);

describe('the steps of a route on a Vélib’', () => {
  it('walk to the station, ride to another, then walk, with the bikes and the free docks', () => {
    expect(rentalOf(withRide(RIDE), rentalWords)?.lines).toEqual([
      'Walk to the Square Durand station (4 min) · 6 bikes, 2 are electric',
      'Take a Vélib’ at Square Durand, leave it at Rue Martin (17 min) · 12 free docks',
      'Walk to the destination (3 min)'
    ]);
  });

  it('count a single bike and a single free dock', () => {
    const one = {
      ...RENTAL,
      from: { name: 'Quai', vehiclesAvailable: 1, electricAvailable: 1 },
      to: { name: 'Rue', vehiclesAvailable: 0, docksAvailable: 1 }
    };
    expect(rentalOf(withRide({ ...RIDE, rental: one }), rentalWords)?.lines.slice(0, 2)).toEqual([
      'Walk to the Quai station (4 min) · 1 bike, 1 is electric',
      'Take a Vélib’ at Quai, leave it at Rue (17 min) · 1 free dock'
    ]);
  });

  it('say nothing of electric bikes or free docks the service does not count', () => {
    const uncounted = { ...RENTAL, from: { name: 'Quai', vehiclesAvailable: 6 }, to: { name: 'Rue', vehiclesAvailable: 0 } };
    expect(rentalOf(withRide({ ...RIDE, rental: uncounted }), rentalWords)?.lines.slice(0, 2)).toEqual([
      'Walk to the Quai station (4 min) · 6 bikes',
      'Take a Vélib’ at Quai, leave it at Rue (17 min)'
    ]);
  });

  it('take a short walk as a minute', () => {
    expect(rentalOf(routed([WALK, RIDE, { ...LAST, duration: 10 }]), rentalWords)?.lines[2]).toBe(
      'Walk to the destination (1 min)'
    );
  });

  it('open the site of the service', () => {
    const view = rentalOf(withRide(RIDE), rentalWords);
    expect([view?.open, view?.url]).toEqual(['Open Vélib’', 'https://www.velib-metropole.fr/']);
  });
});

describe('the notes under the steps of a Vélib’', () => {
  it('say the bikes and the free docks are those of the search', () => {
    expect(rentalOf(withRide(RIDE), rentalWords)?.notes).toEqual([
      'Bikes and free docks at the time of the search: check in the app before you go.'
    ]);
  });

  it('say the free docks are unknown, and the bikes alone are those of the search', () => {
    const docksUnknown = { ...RENTAL, to: { name: 'Rue', vehiclesAvailable: 0 } };
    expect(rentalOf(withRide({ ...RIDE, rental: docksUnknown }), rentalWords)?.notes).toEqual([
      'Free docks unavailable for now: number of bikes only.',
      'Bikes at the time of the search: check in the app before you go.'
    ]);
  });
});

describe('no step of a Vélib’', () => {
  it('for a route on the visitor’s own bike', () => {
    expect(rentalOf(routed([{ mode: 'bike', path: [START, END], duration: 600 }]), rentalWords)).toBeUndefined();
  });

  it('for a route that does not time its first walk', () => {
    expect(rentalOf(routed([{ mode: 'walk', path: [START, STATION] }, RIDE, LAST]), rentalWords)).toBeUndefined();
  });

  it('for a route that does not time its ride', () => {
    expect(rentalOf(withRide({ mode: 'bike', path: [STATION, OTHER_STATION], rental: RENTAL }), rentalWords)).toBeUndefined();
  });

  it('for a route that does not time its last walk', () => {
    expect(rentalOf(routed([WALK, RIDE, { mode: 'walk', path: [OTHER_STATION, END] }]), rentalWords)).toBeUndefined();
  });

  it('for a ride that is not a rental', () => {
    expect(rentalOf(withRide({ mode: 'bike', path: [STATION, OTHER_STATION], duration: 1010 }), rentalWords)).toBeUndefined();
  });

  it('while the directions are closed', () => {
    expect(rentalOf({ kind: 'closed' }, rentalWords)).toBeUndefined();
  });
});
