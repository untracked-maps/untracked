import { BehaviorSubject, type Observable, of, Subject, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Bike } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';
import { type Suggestion, suggestMode } from './suggest-mode';

type Coordinates = Parameters<ReturnType<typeof suggestMode>>[0]['destination'];

const EARTH_RADIUS = 6_371_008.8;

const PLACE: Coordinates = { longitude: 0, latitude: 0 };

const away = (metres: number): Coordinates => ({ longitude: 0, latitude: (metres * 180) / (EARTH_RADIUS * Math.PI) });

const suggested = (position: Coordinates | undefined, kept?: Mode, bike?: Bike): Suggestion | undefined => {
  const seen: Suggestion[] = [];
  suggestMode({ keptMode: () => of(kept), keptBike: () => of(bike) })({
    positions: of(position),
    destination: PLACE
  }).subscribe((suggestion) => {
    seen.push(suggestion);
  });
  return seen.at(-1);
};

const suggestionsWhile = (positions: Observable<Coordinates | undefined>): readonly Suggestion[] => {
  const seen: Suggestion[][] = [];
  suggestMode({ keptMode: () => of(undefined), keptBike: () => of(undefined) })({ positions, destination: PLACE })
    .pipe(toArray())
    .subscribe((all) => {
      seen.push(all);
    });
  return seen.flat();
};

describe('the time suggested', () => {
  it('needs the position of the visitor', () => {
    expect(suggested(undefined)).toStrictEqual({ kind: 'unknown' });
  });

  it('gives no time next to the place', () => {
    expect(suggested(away(59))).toStrictEqual({ kind: 'near' });
  });

  it('gives a time from sixty metres', () => {
    expect(suggested(away(60))).toStrictEqual({ kind: 'estimated', mode: 'walk', minutes: 1 });
  });

  it('measures the distance across longitudes too', () => {
    expect(suggested({ longitude: 0.009, latitude: 0 }, 'car')).toStrictEqual({ kind: 'estimated', mode: 'car', minutes: 4 });
  });
});

describe('the mode suggested after the last one', () => {
  it('walks a short way whatever the last mode', () => {
    expect(suggested(away(615), 'car')).toStrictEqual({ kind: 'estimated', mode: 'walk', minutes: 10 });
  });

  it('keeps the last mode beyond a short walk', () => {
    expect(suggested(away(650), 'car')).toStrictEqual({ kind: 'estimated', mode: 'car', minutes: 3 });
  });

  it('adds the wait to transit', () => {
    expect(suggested(away(2000), 'transit')).toStrictEqual({ kind: 'estimated', mode: 'transit', minutes: 12 });
  });

  it('keeps the bike up to forty-five minutes', () => {
    expect(suggested(away(8654), 'bike')).toStrictEqual({ kind: 'estimated', mode: 'bike', minutes: 45 });
  });

  it('takes transit for a longer bike ride', () => {
    expect(suggested(away(8800), 'bike')).toStrictEqual({ kind: 'estimated', mode: 'transit', minutes: 39 });
  });

  it('keeps walking up to twenty-five minutes', () => {
    expect(suggested(away(1538), 'walk')).toStrictEqual({ kind: 'estimated', mode: 'walk', minutes: 25 });
  });

  it('takes transit for a longer walk', () => {
    expect(suggested(away(1570), 'walk')).toStrictEqual({ kind: 'estimated', mode: 'transit', minutes: 10 });
  });

  it('keeps the car however far', () => {
    expect(suggested(away(27_692), 'car')).toStrictEqual({ kind: 'estimated', mode: 'car', minutes: 120 });
  });

  it('keeps transit however far', () => {
    expect(suggested(away(50_000), 'transit')).toStrictEqual({ kind: 'estimated', mode: 'transit', minutes: 201 });
  });
});

describe('the mode suggested to a first visitor', () => {
  it('walks up to twenty minutes without a last mode', () => {
    expect(suggested(away(1231))).toStrictEqual({ kind: 'estimated', mode: 'walk', minutes: 20 });
  });

  it('takes transit beyond twenty minutes without a last mode', () => {
    expect(suggested(away(1262))).toStrictEqual({ kind: 'estimated', mode: 'transit', minutes: 9 });
  });
});

describe('the suggestion over time', () => {
  it('tells a new suggestion when the visitor moves', () => {
    expect(suggestionsWhile(of(away(1000), away(3000)))).toStrictEqual([
      { kind: 'estimated', mode: 'walk', minutes: 16 },
      { kind: 'estimated', mode: 'transit', minutes: 16 }
    ]);
  });

  it('tells a suggestion once while it stays the same', () => {
    expect(suggestionsWhile(of(away(1000), away(1001)))).toStrictEqual([{ kind: 'estimated', mode: 'walk', minutes: 16 }]);
  });

  it('follows the mode the visitor keeps', () => {
    const kept = new BehaviorSubject<Mode | undefined>(undefined);
    const seen: Suggestion[] = [];
    suggestMode({ keptMode: () => kept, keptBike: () => of(undefined) })({
      positions: of(away(3000)),
      destination: PLACE
    }).subscribe((suggestion) => {
      seen.push(suggestion);
    });
    kept.next('bike');
    expect(seen.at(-1)).toStrictEqual({ kind: 'estimated', mode: 'bike', minutes: 16 });
  });

  it('waits for the position before telling anything', () => {
    const seen: Suggestion[] = [];
    suggestMode({ keptMode: () => of(undefined), keptBike: () => of(undefined) })({
      positions: new Subject(),
      destination: PLACE
    }).subscribe((suggestion) => {
      seen.push(suggestion);
    });
    expect(seen).toStrictEqual([]);
  });
});

describe('the time suggested in Paris', () => {
  const lune: Coordinates = { longitude: 2.36, latitude: 48.86 };

  const suggestedTo = (position: Coordinates): readonly Suggestion[] => {
    const seen: Suggestion[] = [];
    suggestMode({ keptMode: () => of(undefined), keptBike: () => of(undefined) })({
      positions: of(position),
      destination: lune
    }).subscribe((suggestion) => {
      seen.push(suggestion);
    });
    return seen;
  };

  it('measures a kilometre to the north', () => {
    expect(suggestedTo({ longitude: 2.36, latitude: 48.869 })).toStrictEqual([
      { kind: 'estimated', mode: 'walk', minutes: 16 }
    ]);
  });

  it('measures a kilometre to the east', () => {
    expect(suggestedTo({ longitude: 2.3737, latitude: 48.86 })).toStrictEqual([
      { kind: 'estimated', mode: 'walk', minutes: 16 }
    ]);
  });
});

describe('the time suggested by the type of bike', () => {
  it('rides an electric bike at 22 km/h', () => {
    expect(suggested(away(3000), 'bike', 'electric')).toStrictEqual({ kind: 'estimated', mode: 'bike', minutes: 11 });
  });

  it('rides a Vélib’ at the speed of a regular bike', () => {
    expect(suggested(away(3000), 'bike', 'shared')).toStrictEqual(suggested(away(3000), 'bike', 'regular'));
  });

  it('walks at its own speed whatever the type of bike', () => {
    expect(suggested(away(923), 'walk', 'electric')).toStrictEqual({ kind: 'estimated', mode: 'walk', minutes: 15 });
  });
});
