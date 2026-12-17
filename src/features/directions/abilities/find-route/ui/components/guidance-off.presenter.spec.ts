import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import { guidanceViewOf } from './guidance.presenter';
import { guidanceWords } from './guidance-words.presenter';

const QUAI = { longitude: 4.83, latitude: 45.76 };
const POINT = { longitude: 4.84, latitude: 45.76 };
const ASIDE = { longitude: 4.8305, latitude: 45.7595 };
const AT = new Date('2026-12-16T08:00:00Z');

const said = (word: string) => (): string => word;

const ALONG: Itinerary = {
  departure: AT,
  arrival: AT,
  distance: 780,
  legs: [{ mode: 'walk', path: [QUAI, POINT], steps: [{ turn: 'depart', distance: 780, at: QUAI }] }]
};

const viewWith = (off?: typeof ASIDE, instead?: Itinerary): ReturnType<typeof guidanceViewOf> =>
  guidanceViewOf(
    {
      kind: 'routed',
      mode: 'walk',
      bike: 'regular',
      lineKinds: [],
      fastest: false,
      others: [],
      routes: { walk: ALONG },
      trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Point', at: POINT } },
      guidance: {
        kind: 'guided',
        route: ALONG,
        arrival: AT,
        current: 0,
        arrived: false,
        leavable: true,
        ...(off === undefined ? {} : { off }),
        ...(instead === undefined ? {} : { instead })
      }
    } satisfies Directions,
    {
      minutes: (minutes) => `${minutes}′`,
      hours: (hours) => `${hours}ʰ`,
      turns: { depart: said('go'), left: said('l'), right: said('r') },
      arrivalAt: (place) => `to ${place}`,
      stopAt: (place) => `via ${place}`,
      position: said('here'),
      now: said('now'),
      arrived: said('there'),
      legs: guidanceWords.legs
    },
    { locale: 'en', timeZone: 'UTC' }
  );

describe('the guidance once the visitor has left the route', () => {
  it('tells the visitor is off the route', () => {
    expect(viewWith(ASIDE)?.off).toBe(true);
  });

  it('follows where the visitor stands', () => {
    expect(viewWith(ASIDE)?.follow.at).toEqual(ASIDE);
  });
});

describe('the guidance on the route', () => {
  it('tells the visitor is on the route', () => {
    expect(viewWith()?.off).toBe(false);
  });
});

describe('the walk offered when no line is of use', () => {
  it('gives its time on foot', () => {
    expect(viewWith(ASIDE, { ...ALONG, arrival: new Date(AT.getTime() + 14 * 60_000) })?.walking).toBe('14′');
  });

  it('gives no time on foot without a walk offered', () => {
    expect(viewWith(ASIDE)?.walking).toBe('');
  });
});
