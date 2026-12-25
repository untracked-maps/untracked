import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Leg } from '../../domain/itinerary';
import type { Compared } from '../../domain/route-choice';
import type { Trip } from '../../domain/trip';
import { type ChoiceWords, othersOf, routesOnMapOf, sameRoutesOnMap } from './route-choice.presenter';

const WORDS: ChoiceWords = {
  minutes: (minutes) => `${minutes} min`,
  hours: (hours, minutes) => `${hours} h ${minutes}`,
  arrival: (time, distance) => `${time} ${distance}`,
  departure: (time, distance) => `${time} ${distance}`,
  more: (duration) => `${duration} de plus`,
  fewer: (duration) => `${duration} de moins`,
  sameTimeLonger: (distance) => `Même durée · ${distance} de plus`,
  sameTime: () => 'Autre itinéraire, même durée',
  bubbleMore: (duration) => `+${duration}`,
  bubbleLess: (duration) => `−${duration}`,
  bubbleSame: () => 'Même durée',
  choose: (duration, compared) => `Choisir ${duration}, ${compared}`,
  turns: { depart: () => 'Partez', left: () => 'Tournez à gauche', right: () => 'Tournez à droite' },
  arrivalAt: (destination) => `Arrivée : ${destination}`,
  stopAt: (stop) => `Arrêt : ${stop}`,
  resumesAt: (time) => `Reprise à ${time}`,
  position: () => 'Votre position'
};

const START = { longitude: 2.35, latitude: 48.85 };
const END = { longitude: 2.36, latitude: 48.86 };
const DEPARTURE = new Date(2026, 11, 7, 14, 0);
const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Boulangerie Lune', at: END } };

const routeOf = (minutes: number, legs: readonly [Leg, ...Leg[]] = [{ mode: 'walk', path: [START, END] }]): Itinerary => ({
  departure: DEPARTURE,
  arrival: new Date(DEPARTURE.getTime() + minutes * 60_000),
  distance: 1500,
  legs
});

const CHOSEN = routeOf(18, [
  { mode: 'walk', path: [START, END], steps: [{ turn: 'depart', distance: 344, at: START }] },
  { mode: 'walk', path: [END, START], steps: [{ turn: 'left', distance: 1180, at: END }] }
]);

const OTHER = routeOf(21);

const withOther = (compared: Compared, trip: Trip = TRIP): Extract<Directions, { readonly kind: 'routed' }> => ({
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  mode: 'walk',
  trip,
  routes: { walk: CHOSEN },
  fastest: true,
  others: [{ rank: 1, route: OTHER, compared }]
});

const comparedText = (compared: Compared): string | undefined => othersOf(withOther(compared), WORDS, 'fr')[0]?.compared;

describe('the other routes', () => {
  it('give their rank, their duration and how they compare', () => {
    expect(othersOf(withOther({ kind: 'slower', minutes: 3 }), WORDS, 'fr')).toEqual([
      { rank: 1, duration: '21 min', compared: '3 min de plus' }
    ]);
  });

  it('say how much faster a route is', () => {
    expect(comparedText({ kind: 'faster', minutes: 2 })).toBe('2 min de moins');
  });

  it('say how much longer a route of the same time is', () => {
    expect(comparedText({ kind: 'as long', longer: 300 })?.replaceAll(/\s/gu, ' ')).toBe('Même durée · 300 m de plus');
  });

  it('say how much longer a route of the same time is from five metres', () => {
    expect(comparedText({ kind: 'as long', longer: 5 })?.replaceAll(/\s/gu, ' ')).toBe('Même durée · 10 m de plus');
  });

  it('call a route of the same time and the same length another route', () => {
    expect(comparedText({ kind: 'as long', longer: 4 })).toBe('Autre itinéraire, même durée');
  });

  it('call a shorter route of the same time another route', () => {
    expect(comparedText({ kind: 'as long', longer: -300 })).toBe('Autre itinéraire, même durée');
  });

  it('are absent without a route', () => {
    expect(othersOf({ kind: 'closed' }, WORDS, 'fr')).toEqual([]);
  });
});

describe('the routes on the map', () => {
  it('are the route chosen and the others, with their rank', () => {
    expect(routesOnMapOf(withOther({ kind: 'slower', minutes: 3 }))).toEqual({
      chosen: CHOSEN,
      others: [{ rank: 1, route: OTHER }]
    });
  });

  it('carry no step when none is framed', () => {
    expect(Object.keys(routesOnMapOf(withOther({ kind: 'slower', minutes: 3 })) ?? {})).toEqual(['chosen', 'others']);
  });

  it('carry the step framed', () => {
    expect(routesOnMapOf({ ...withOther({ kind: 'slower', minutes: 3 }), step: 0 })?.step).toBe(0);
  });

  it('are absent before the route of the mode shown', () => {
    expect(routesOnMapOf({ ...withOther({ kind: 'slower', minutes: 3 }), mode: 'car' })).toBeUndefined();
  });

  it('are absent without a route', () => {
    expect(routesOnMapOf({ kind: 'closed' })).toBeUndefined();
  });

  it('are the route guided alone during the guidance', () => {
    expect(
      routesOnMapOf({
        ...withOther({ kind: 'slower', minutes: 3 }),
        guidance: { kind: 'guided', route: CHOSEN, arrival: DEPARTURE, current: 0, arrived: false, leavable: true }
      })?.others
    ).toEqual([]);
  });

  it('draw the route guided from the step under way', () => {
    expect(
      routesOnMapOf({
        ...withOther({ kind: 'slower', minutes: 3 }),
        guidance: { kind: 'guided', route: CHOSEN, arrival: DEPARTURE, current: 1, arrived: false, leavable: true }
      })?.chosen.legs.map(({ path }) => path)
    ).toEqual([[END, START]]);
  });

  it('draw the new route once the visitor who left the first one asks for it', () => {
    expect(
      routesOnMapOf({
        ...withOther({ kind: 'slower', minutes: 3 }),
        guidance: { kind: 'guided', route: OTHER, arrival: DEPARTURE, current: 0, arrived: false, leavable: true }
      })?.chosen
    ).toEqual(OTHER);
  });

  it('are absent once the visitor has arrived', () => {
    expect(
      routesOnMapOf({
        ...withOther({ kind: 'slower', minutes: 3 }),
        guidance: { kind: 'guided', route: CHOSEN, arrival: DEPARTURE, current: 2, arrived: true, leavable: false }
      })
    ).toBeUndefined();
  });

  it('keep the others while the guidance is only ready', () => {
    expect(routesOnMapOf({ ...withOther({ kind: 'slower', minutes: 3 }), guidance: { kind: 'ready' } })?.others).toHaveLength(
      1
    );
  });
});

describe('the same routes on the map', () => {
  const routes = { chosen: CHOSEN, others: [{ rank: 1, route: OTHER }] };

  it('are the same routes, ranked anew', () => {
    expect(sameRoutesOnMap(routes, { chosen: CHOSEN, others: [{ rank: 2, route: OTHER }] })).toBe(true);
  });

  it('differ by the route chosen', () => {
    expect(sameRoutesOnMap(routes, { ...routes, chosen: OTHER })).toBe(false);
  });

  it('differ by fewer other routes', () => {
    expect(sameRoutesOnMap(routes, { ...routes, others: [] })).toBe(false);
  });

  it('differ by more other routes', () => {
    expect(sameRoutesOnMap({ ...routes, others: [] }, routes)).toBe(false);
  });

  it('differ by another route', () => {
    expect(sameRoutesOnMap(routes, { ...routes, others: [{ rank: 1, route: CHOSEN }] })).toBe(false);
  });

  it('differ by the step framed', () => {
    expect(sameRoutesOnMap(routes, { ...routes, step: 0 })).toBe(false);
  });

  it('are the same when absent', () => {
    expect(sameRoutesOnMap(undefined, undefined)).toBe(true);
  });

  it('differ when one is absent', () => {
    expect(sameRoutesOnMap(routes, undefined)).toBe(false);
  });
});
