import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import type { Compared } from '../../domain/route-choice';
import type { Coordinates, Trip } from '../../domain/trip';
import { bubblesOf } from './route-bubbles.presenter';
import type { ChoiceWords } from './route-choice.presenter';

const WORDS: ChoiceWords = {
  bubbleMore: (duration) => `+${duration}`,
  bubbleLess: (duration) => `−${duration}`,
  bubbleSame: () => 'Même durée',
  choose: (duration, compared) => `${duration}, ${compared}`,
  position: () => 'Votre position',
  arrivalAt: (destination) => destination,
  stopAt: (stop) => `Stop: ${stop}`,
  resumesAt: (time) => `Resumes at ${time}`,
  turns: { depart: () => 'Partez', left: () => 'Gauche', right: () => 'Droite' },
  sameTime: () => 'Autre itinéraire',
  sameTimeLonger: (distance) => `${distance} de plus`,
  fewer: (duration) => `${duration} de moins`,
  more: (duration) => `${duration} de plus`,
  arrival: (time, distance) => `${time} ${distance}`,
  departure: (time, distance) => `${time} ${distance}`,
  hours: (hours, minutes) => `${hours} h ${minutes}`,
  minutes: (minutes) => `${minutes} min`
};

const at = (longitude: number, latitude: number): Coordinates => ({ longitude, latitude });

const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: at(0.03, 0.03) } };
const DEPARTURE = new Date(2026, 11, 7, 14, 0);

const along = (
  minutes: number,
  [first, second, ...others]: readonly [Coordinates, Coordinates, ...Coordinates[]]
): Itinerary => ({
  departure: DEPARTURE,
  arrival: new Date(DEPARTURE.getTime() + minutes * 60_000),
  distance: 1500,
  legs: [{ mode: 'walk', path: [first, second, ...others] }]
});

const STAIRS = along(18, [
  at(0, 0),
  at(0.01, 0),
  at(0.01, 0.01),
  at(0.02, 0.01),
  at(0.02, 0.02),
  at(0.03, 0.02),
  at(0.03, 0.03)
]);

const MIRROR = along(18, [
  at(0, 0),
  at(0, 0.01),
  at(0.01, 0.01),
  at(0.01, 0.02),
  at(0.02, 0.02),
  at(0.02, 0.03),
  at(0.03, 0.03)
]);

const AROUND = along(21, [at(0, 0), at(0, -0.01), at(0.03, -0.01), at(0.03, 0.03)]);

const routed = (
  chosen: Itinerary,
  others: readonly [Itinerary, Compared][] = []
): Extract<Directions, { readonly kind: 'routed' }> => ({
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  mode: 'walk',
  trip: TRIP,
  routes: { walk: chosen },
  fastest: false,
  others: others.map(([route, compared], index) => ({ rank: index + 1, route, compared }))
});

const rounded = ({ longitude, latitude }: Coordinates): Coordinates => ({
  longitude: Number(longitude.toFixed(6)),
  latitude: Number(latitude.toFixed(6))
});

const placesOf = (directions: Directions): readonly Coordinates[] =>
  bubblesOf(directions, WORDS, 'fr').map((bubble) => rounded(bubble.at));

describe('the bubbles of the routes', () => {
  it('give the time of the route chosen, then how each other route compares', () => {
    expect(
      bubblesOf(
        routed(STAIRS, [
          [AROUND, { kind: 'slower', minutes: 3 }],
          [MIRROR, { kind: 'faster', minutes: 2 }],
          [MIRROR, { kind: 'as long', longer: 0 }]
        ]),
        WORDS,
        'fr'
      ).map(({ rank, text, label }) => [rank, text, label])
    ).toEqual([
      [undefined, '18 min', ''],
      [1, '+3 min', '21 min, 3 min de plus'],
      [2, '−2 min', '18 min, 2 min de moins'],
      [3, 'Même durée', '18 min, Autre itinéraire']
    ]);
  });

  it('put the bubble of the route chosen halfway along it', () => {
    expect(placesOf(routed(STAIRS))).toEqual([at(0.02, 0.01)]);
  });

  it('put the bubble of the route chosen inside a stretch', () => {
    expect(placesOf(routed(along(18, [at(0, 0), at(0.02, 0)])))).toEqual([at(0.01, 0)]);
  });

  it('put the bubble of a route of one point on that point', () => {
    expect(placesOf(routed(along(18, [at(0.01, 0.01), at(0.01, 0.01)])))).toEqual([at(0.01, 0.01)]);
  });

  it('put the bubble of another route where it is farthest from the route chosen', () => {
    expect(placesOf(routed(STAIRS, [[AROUND, { kind: 'slower', minutes: 3 }]]))[1]).toEqual(at(0.03, -0.01));
  });

  it('put the bubble of another route nearest its middle among its farthest points', () => {
    expect(placesOf(routed(STAIRS, [[MIRROR, { kind: 'as long', longer: 0 }]]))[1]).toEqual(at(0.01, 0.02));
  });

  it('put the bubble of another route alongside nearest its middle', () => {
    expect(
      placesOf(
        routed(along(18, [at(0, 0), at(0.02, 0)]), [
          [along(19, [at(0, 0.01), at(0.01, 0.01), at(0.02, 0.01)]), { kind: 'slower', minutes: 1 }]
        ])
      )[1]
    ).toEqual(at(0.01, 0.01));
  });

  it('are absent before the route of the mode shown', () => {
    expect(bubblesOf({ ...routed(STAIRS), mode: 'car' }, WORDS, 'fr')).toEqual([]);
  });

  it('are absent by public lines, whose lines carry their own colours', () => {
    expect(bubblesOf({ ...routed(STAIRS), mode: 'transit', routes: { transit: STAIRS } }, WORDS, 'fr')).toEqual([]);
  });

  it('are absent without a route', () => {
    expect(bubblesOf({ kind: 'closed' }, WORDS, 'fr')).toEqual([]);
  });
});

describe('the bubbles of the routes much longer or shorter', () => {
  it('tell a long difference in hours and minutes', () => {
    expect(
      bubblesOf(routed(STAIRS, [[AROUND, { kind: 'slower', minutes: 67 }]]), WORDS, 'fr').map(({ text, label }) => [
        text,
        label
      ])[1]
    ).toEqual(['+1 h 07', '21 min, 1 h 07 de plus']);
  });

  it('tell a long gain in hours and minutes', () => {
    expect(
      bubblesOf(routed(STAIRS, [[MIRROR, { kind: 'faster', minutes: 67 }]]), WORDS, 'fr').map(({ text, label }) => [
        text,
        label
      ])[1]
    ).toEqual(['−1 h 07', '18 min, 1 h 07 de moins']);
  });
});

describe('the bubbles during the guidance', () => {
  it('are absent once guided', () => {
    expect(
      bubblesOf(
        {
          ...routed(STAIRS),
          guidance: { kind: 'guided', route: STAIRS, arrival: DEPARTURE, current: 0, arrived: false, leavable: true }
        },
        WORDS,
        'fr'
      )
    ).toEqual([]);
  });

  it('stay while the guidance is only ready', () => {
    expect(bubblesOf({ ...routed(STAIRS), guidance: { kind: 'ready' } }, WORDS, 'fr')).toHaveLength(1);
  });
});
