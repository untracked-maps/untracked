import { from, NEVER, type ObservedValueOf, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type ShowCompassPorts, showCompass } from './show-compass';

type Orientation = ObservedValueOf<ReturnType<ShowCompassPorts['orientations']>>;

const northsAfter = (orientations: readonly Orientation[], ...guided: readonly boolean[]): readonly (number | undefined)[] => {
  const norths: (number | undefined)[] = [];
  showCompass({ orientations: () => from(orientations), putNorthUp: (): void => undefined })({
    presses: NEVER,
    guided: from(guided)
  }).subscribe((north) => {
    norths.push(north);
  });
  return norths;
};

const TURNED: Orientation = { bearing: 30, pitch: 0 };

const TILTED: Orientation = { bearing: 0, pitch: 40 };

describe('show the compass', () => {
  it('shows none on a flat map with north up', () => {
    expect(northsAfter([{ bearing: 0, pitch: 0 }], false)).toEqual([undefined]);
  });

  it('points to north on a turned map', () => {
    expect(northsAfter([TURNED], false)).toEqual([undefined, -30]);
  });

  it('points straight up on a map that is only tilted', () => {
    expect(northsAfter([TILTED], false)).toEqual([undefined, 0]);
  });

  it('leaves during the guidance, and comes back after it', () => {
    expect(northsAfter([TURNED], false, true, false)).toEqual([undefined, -30, undefined, -30]);
  });

  it('puts north up at each press', () => {
    const asked: string[] = [];
    const presses = new Subject<void>();
    showCompass({
      orientations: () => of(TURNED),
      putNorthUp: (): void => {
        asked.push('north');
      }
    })({ presses, guided: of(false) }).subscribe();
    presses.next();
    presses.next();

    expect(asked).toEqual(['north', 'north']);
  });
});
