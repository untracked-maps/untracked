import { NEVER, type Observable, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Directions, findRoute } from './find-route';
import type { Itinerary, PlanQuery } from './itinerary';
import type { TripTime } from './trip';

const HERE = { longitude: 2.35, latitude: 48.85 };
const LUNE = { longitude: 2.36, latitude: 48.86 };
const NOW = new Date('2026-12-07T14:00:00Z');
const MINUTE = 60_000;

const later = (minutes: number): Date => new Date(NOW.getTime() + minutes * MINUTE);

const transitFrom = (at: Date): Itinerary => {
  const departure = new Date(at.getTime() + 3 * MINUTE);
  const arrival = new Date(departure.getTime() + 22 * MINUTE);
  return {
    departure: at,
    arrival,
    distance: 2000,
    legs: [
      { mode: 'walk', path: [HERE, HERE], distance: 200 },
      {
        mode: 'transit',
        path: [HERE, LUNE],
        ride: {
          line: { kind: 'subway', name: '21', color: '000000', textColor: 'FFFFFF' },
          from: 'Quai',
          to: 'Gare',
          headsign: 'Terminus',
          departure,
          arrival,
          stops: []
        }
      }
    ]
  };
};

type Asking = {
  readonly clock: Date[];
  readonly details?: Observable<number | undefined>;
  readonly guides?: Observable<boolean>;
  readonly passes?: Observable<number>;
  readonly times?: Observable<TripTime | undefined>;
};

const shownOf = ({ clock, details = of(0), guides = NEVER, passes = NEVER, times = NEVER }: Asking): Directions[] => {
  const seen: Directions[] = [];
  findRoute({
    now: () => clock.at(-1) ?? NOW,
    plan: (_from, _to, mode, { at }: PlanQuery) => (mode === 'transit' ? of([transitFrom(at)]) : NEVER),
    keptMode: () => of('transit'),
    keptBike: () => of(undefined),
    locate: () => of({ kind: 'located', position: HERE })
  })({
    ...{ details, guides, passes, times, departures: NEVER, steps: NEVER, lineKinds: NEVER, ranks: NEVER },
    trips: of({ trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: LUNE } }, mode: undefined }),
    ...{ ends: NEVER, swaps: NEVER, modes: NEVER, bikes: NEVER, names: NEVER, stopRemovals: NEVER, retries: NEVER },
    ...{ deviations: NEVER, reroutes: NEVER }
  }).subscribe((one) => {
    seen.push(one);
  });
  return seen;
};

const guidanceOf = (seen: readonly Directions[]): unknown => {
  const last = seen.at(-1);
  return last?.kind === 'routed' ? last.guidance : undefined;
};

const startedAfter = (minutes: number, passes: Observable<number> = NEVER): readonly Directions[] => {
  const clock = [NOW];
  const guides = new Subject<boolean>();
  const seen = shownOf({ clock, guides, passes });
  clock.push(later(minutes));
  guides.next(true);
  return seen;
};

const askedAgainAfterGone = (): { readonly seen: readonly Directions[]; readonly guides: Subject<boolean> } => {
  const clock = [NOW];
  const guides = new Subject<boolean>();
  const times = new Subject<TripTime | undefined>();
  const seen = shownOf({ clock, guides, times });
  clock.push(later(4));
  guides.next(true);
  times.next(undefined);
  return { seen, guides };
};

const startedAgainAfterGone = (): readonly Directions[] => {
  const { seen, guides } = askedAgainAfterGone();
  guides.next(true);
  return seen;
};

describe('the guidance by transit', () => {
  it('is not offered before a proposal is opened', () => {
    expect(guidanceOf(shownOf({ clock: [NOW], details: NEVER }))).toBeUndefined();
  });

  it('is ready once a proposal is opened', () => {
    expect(guidanceOf(shownOf({ clock: [NOW] }))).toEqual({ kind: 'ready' });
  });

  it('arrives when the service says, whenever it starts', () => {
    expect(guidanceOf(startedAfter(2))).toMatchObject({ arrival: later(25) });
  });

  it('walks, boards, gets off and arrives in four steps', () => {
    expect(guidanceOf(startedAfter(0, of(99)))).toMatchObject({ current: 4 });
  });

  it('can be left on the way to the line', () => {
    expect(guidanceOf(startedAfter(0))).toMatchObject({ leavable: true });
  });

  it('cannot be left where the line is boarded', () => {
    expect(guidanceOf(startedAfter(0, of(1)))).toMatchObject({ leavable: false });
  });

  it('starts when the departure is right now', () => {
    expect(guidanceOf(startedAfter(3))).toMatchObject({ kind: 'guided' });
  });

  it('does not start once the departure has gone', () => {
    expect(guidanceOf(startedAfter(4))).toEqual({ kind: 'missed' });
  });

  it('is ready again once the routes are asked again', () => {
    expect(guidanceOf(askedAgainAfterGone().seen)).toEqual({ kind: 'ready' });
  });

  it('starts on the routes asked again', () => {
    expect(guidanceOf(startedAgainAfterGone())).toMatchObject({ arrival: later(29) });
  });
});
