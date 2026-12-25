import { lastValueFrom, type Observable, of, Subject, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type NearbyPlace, type ToDo, toDoNearby } from './to-do-nearby';

const DOT = { latitude: 48.8566, longitude: 2.3522 };

const placeAt = (id: string, metres: number, extra: Partial<NearbyPlace> = {}): NearbyPlace => ({
  id,
  name: `Café ${id}`,
  kind: 'cafe',
  coordinates: { latitude: DOT.latitude + metres / 111_195, longitude: DOT.longitude },
  ...extra
});

const ABOUT_40: unknown = expect.closeTo(40, 0);

const KNOWN = { openingHours: 'Mo-Su 08:00-20:00' };

type Around = {
  readonly places: readonly NearbyPlace[];
  readonly reviewed?: readonly string[];
  readonly hoursGiven?: readonly string[];
  readonly noDot?: true;
};

const toDoOf = async ({ places, reviewed = [], hoursGiven = [], noDot }: Around): Promise<readonly ToDo[] | undefined> =>
  (
    await lastValueFrom(
      toDoNearby({
        places: () => of(places),
        reviewed: (place): Observable<boolean> => of(reviewed.includes(place.id), false),
        hoursGiven: (place): Observable<boolean> => of(hoursGiven.includes(place.id), false)
      })({ positions: of(noDot === true ? undefined : DOT), changes: of() }).pipe(toArray())
    )
  ).at(-1);

const idsOf = async (around: Around): Promise<readonly string[] | undefined> =>
  (await toDoOf(around))?.map(({ place, missing }) => `${place.id} ${missing}`);

describe('what is to do nearby', () => {
  it('asks for the opening hours of a café whose hours are unknown, for 5 points', async () => {
    expect(await toDoOf({ places: [placeAt('a', 40)] })).toStrictEqual([
      { place: placeAt('a', 40), missing: 'hours', points: 5, metres: ABOUT_40 }
    ]);
  });

  it('asks for a review of a café whose hours are known, for 1 point', async () => {
    expect(await toDoOf({ places: [placeAt('a', 40, KNOWN)] })).toStrictEqual([
      { place: placeAt('a', 40, KNOWN), missing: 'review', points: 1, metres: ABOUT_40 }
    ]);
  });

  it('asks nothing of a reviewed café whose hours are known', async () => {
    expect(await idsOf({ places: [placeAt('a', 40, KNOWN)], reviewed: ['a'] })).toStrictEqual([]);
  });

  it('asks a review of a place that never has opening hours', async () => {
    expect(await idsOf({ places: [placeAt('a', 40, { kind: 'bench' })] })).toStrictEqual(['a review']);
  });

  it('keeps the nearest first', async () => {
    expect(await idsOf({ places: [placeAt('far', 200), placeAt('near', 20), placeAt('mid', 100)] })).toStrictEqual([
      'near hours',
      'mid hours',
      'far hours'
    ]);
  });

  it('keeps a place at 300 metres and leaves one beyond', async () => {
    expect(await idsOf({ places: [placeAt('in', 300.5), placeAt('out', 301.2)] })).toStrictEqual(['in hours']);
  });

  it('keeps the five nearest only', async () => {
    expect(
      await idsOf({ places: ['a', 'b', 'c', 'd', 'e', 'f'].map((id, index) => placeAt(id, 10 * (index + 1))) })
    ).toStrictEqual(['a hours', 'b hours', 'c hours', 'd hours', 'e hours']);
  });

  it('is empty with no place around', async () => {
    expect(await toDoOf({ places: [] })).toStrictEqual([]);
  });

  it('is nothing to show without the position dot', async () => {
    expect(await toDoOf({ places: [placeAt('a', 40)], noDot: true })).toBeUndefined();
  });

  it('is told again after each change', async () => {
    const changes = new Subject<string>();
    const told = lastValueFrom(
      toDoNearby({ places: () => of([]), reviewed: () => of(false), hoursGiven: () => of(false) })({
        positions: of(DOT),
        changes
      }).pipe(toArray())
    );
    changes.next('reviewed');
    changes.complete();
    expect(await told).toHaveLength(2);
  });
});

describe('what is to do at a café whose hours the visitor gave', () => {
  it('is a review', async () => {
    expect(await idsOf({ places: [placeAt('a', 40)], hoursGiven: ['a'] })).toStrictEqual(['a review']);
  });

  it('is nothing once reviewed', async () => {
    expect(await idsOf({ places: [placeAt('a', 40)], hoursGiven: ['a'], reviewed: ['a'] })).toStrictEqual([]);
  });
});
