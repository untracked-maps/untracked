import { from, mergeMap, NEVER, type Observable, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Directions, findRoute } from './find-route';
import type { Itineraries, Itinerary } from './itinerary';

const START = { longitude: 2.34, latitude: 48.85 };
const END = { longitude: 2.37, latitude: 48.87 };
const AT = new Date('2026-12-08T09:00:00Z');
const MINUTE = 60_000;

const ridden = (leaves: number, minutes: number, line: string): Itinerary => {
  const departure = new Date(AT.getTime() + leaves * MINUTE);
  return {
    departure,
    arrival: new Date(departure.getTime() + minutes * MINUTE),
    distance: 2000,
    legs: [
      {
        mode: 'transit',
        path: [START, END],
        ride: {
          line: { kind: 'subway', name: line, color: '111111', textColor: 'EEEEEE' },
          from: 'Arrêt',
          to: 'Fin',
          headsign: 'Fin',
          departure,
          arrival: departure,
          stops: []
        }
      }
    ]
  };
};

const ROUTES: Itineraries = [ridden(1, 22, '21'), ridden(4, 21, '21'), ridden(3, 25, '990'), ridden(9, 25, '990')];

type Pick =
  | { readonly rank: number }
  | { readonly detail: number | undefined }
  | { readonly departure: number }
  | { readonly step: number | undefined }
  | { readonly mode: 'walk' | 'transit' };

const picked = <T>(played: Observable<Pick>, read: (pick: Pick) => readonly T[]): Observable<T> =>
  played.pipe(mergeMap((pick) => from(read(pick))));

const shownAfter = (...picks: readonly Pick[]): Directions => {
  const all: Directions[] = [];
  const played = new Subject<Pick>();
  const edits = {
    ends: NEVER,
    swaps: NEVER,
    bikes: NEVER,
    names: NEVER,
    lineKinds: NEVER,
    times: NEVER,
    stopRemovals: NEVER,
    retries: NEVER,
    ...{ guides: NEVER, passes: NEVER, deviations: NEVER, reroutes: NEVER }
  };
  findRoute({
    now: () => AT,
    plan: (_from, _to, mode) => of(mode === 'transit' ? ROUTES : [ridden(0, 30, '')]),
    keptMode: () => of('transit'),
    keptBike: () => of(undefined),
    locate: () => of({ kind: 'located', position: START })
  })({
    ...edits,
    trips: of({ trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Fin', at: END } }, mode: undefined }),
    modes: picked(played, (pick) => ('mode' in pick ? [pick.mode] : [])),
    ranks: picked(played, (pick) => ('rank' in pick ? [pick.rank] : [])),
    details: picked(played, (pick) => ('detail' in pick ? [pick.detail] : [])),
    departures: picked(played, (pick) => ('departure' in pick ? [pick.departure] : [])),
    steps: picked(played, (pick) => ('step' in pick ? [pick.step] : []))
  }).subscribe((directions) => {
    all.push(directions);
  });
  from(picks).subscribe(played);
  return all.at(-1) ?? { kind: 'closed' };
};

const transitOf = (directions: Directions): Itinerary | undefined =>
  directions.kind === 'routed' ? directions.routes.transit : undefined;

const leavesOf = (directions: Directions): number | undefined => {
  const route = transitOf(directions);
  return route === undefined ? undefined : (route.departure.getTime() - AT.getTime()) / MINUTE;
};

const detailOf = (directions: Directions): boolean | undefined =>
  directions.kind === 'routed' ? directions.detail : undefined;

describe('the detail of a proposal', () => {
  it('is not shown at first', () => {
    expect(detailOf(shownAfter())).toBeUndefined();
  });

  it('is shown for the proposal opened', () => {
    expect(detailOf(shownAfter({ detail: 1 }))).toBe(true);
  });

  it('chooses the proposal opened', () => {
    expect(leavesOf(shownAfter({ detail: 1 }))).toBe(3);
  });

  it('is closed when the visitor goes back to the proposals', () => {
    expect(detailOf(shownAfter({ detail: 1 }, { detail: undefined }))).toBeUndefined();
  });

  it('leaves the proposal chosen when the visitor goes back to the proposals', () => {
    expect(leavesOf(shownAfter({ detail: 1 }, { detail: undefined }))).toBe(3);
  });

  it('is closed when the visitor chooses a proposal', () => {
    expect(detailOf(shownAfter({ detail: 1 }, { rank: 0 }))).toBeUndefined();
  });

  it('is closed when the visitor chooses another mode', () => {
    expect(detailOf(shownAfter({ detail: 1 }, { mode: 'walk' }, { mode: 'transit' }))).toBeUndefined();
  });

  it('is not shown on foot', () => {
    expect(detailOf(shownAfter({ mode: 'walk' }, { detail: 0 }))).toBeUndefined();
  });
});

describe('another departure of the proposal opened', () => {
  it('becomes the route by transit', () => {
    expect(leavesOf(shownAfter({ detail: 0 }, { departure: 1 }))).toBe(4);
  });

  it('leaves the first departure when unknown', () => {
    expect(leavesOf(shownAfter({ detail: 0 }, { departure: 5 }))).toBe(1);
  });

  it('stays when the same proposal opens again', () => {
    expect(leavesOf(shownAfter({ detail: 0 }, { departure: 1 }, { detail: undefined }, { detail: 0 }))).toBe(4);
  });

  it('gives way to the first departure of another proposal opened', () => {
    expect(leavesOf(shownAfter({ detail: 0 }, { departure: 1 }, { detail: 1 }, { detail: 0 }))).toBe(1);
  });

  it('gives way to the first departure when the visitor chooses a proposal', () => {
    expect(leavesOf(shownAfter({ detail: 0 }, { departure: 1 }, { rank: 0 }))).toBe(1);
  });

  it('leaves the other proposals at their first departure', () => {
    const shown = shownAfter({ detail: 0 }, { departure: 1 });
    expect(shown.kind === 'routed' ? shown.proposals?.[1]?.route : undefined).toStrictEqual(ROUTES[2]);
  });

  it('is shown in its proposal', () => {
    const shown = shownAfter({ detail: 0 }, { departure: 1 });
    expect(shown.kind === 'routed' ? shown.proposals?.[0]?.route : undefined).toBe(transitOf(shown));
  });
});

const stepOf = (directions: Directions): number | undefined => (directions.kind === 'routed' ? directions.step : undefined);

describe('a step framed', () => {
  it('is a leg of the proposal opened', () => {
    expect(stepOf(shownAfter({ detail: 0 }, { step: 0 }))).toBe(0);
  });

  it('is none outside the detail', () => {
    expect(stepOf(shownAfter({ step: 0 }))).toBeUndefined();
  });

  it('is none beyond the legs of the route', () => {
    expect(stepOf(shownAfter({ detail: 0 }, { step: 1 }))).toBeUndefined();
  });

  it('gives way to the whole trip', () => {
    expect(stepOf(shownAfter({ detail: 0 }, { step: 0 }, { step: undefined }))).toBeUndefined();
  });

  it('gives way to the whole trip when the detail closes', () => {
    expect(stepOf(shownAfter({ detail: 0 }, { step: 0 }, { detail: undefined }, { detail: 0 }))).toBeUndefined();
  });

  it('gives way to the whole trip when another proposal opens', () => {
    expect(stepOf(shownAfter({ detail: 0 }, { step: 0 }, { detail: 1 }))).toBeUndefined();
  });

  it('gives way to the whole trip when another departure is taken', () => {
    expect(stepOf(shownAfter({ detail: 0 }, { step: 0 }, { departure: 1 }))).toBeUndefined();
  });

  it('gives way to the whole trip when a proposal is chosen', () => {
    expect(stepOf(shownAfter({ detail: 0 }, { step: 0 }, { rank: 0 }, { detail: 0 }))).toBeUndefined();
  });

  it('is none for the modes not shown', () => {
    const shown = shownAfter({ detail: 0 }, { step: 0 }, { mode: 'walk' });
    expect(shown.kind === 'routed' ? shown.step : 0).toBeUndefined();
  });
});
