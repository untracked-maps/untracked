import { lastValueFrom, type Observable, of, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Colour } from './colour';
import type { Counted } from './earn-points';
import { colourOf, paletteAt, positionColour } from './position-colour';

const withPoints = (points: number): readonly Counted[] => [
  { kind: 'correction', place: 'cafe-des-lilas', day: '2026-12-20', points }
];

const shownOf = (
  points: number,
  choices: Observable<Colour>,
  kept: Observable<Colour> = of<Colour[]>('classic', 'red')
): Promise<readonly Colour[]> =>
  lastValueFrom(
    positionColour({
      keptColour: () => kept,
      keepColour: () => of('kept', 'kept again'),
      keptContributions: () => of(withPoints(points), withPoints(0))
    })({ choices }).pipe(toArray())
  );

describe('the colour of the position dot', () => {
  it('starts with the colour kept on the device', async () => {
    expect(await shownOf(0, of(), of('violet'))).toStrictEqual(['violet']);
  });

  it('turns to an unlocked colour chosen', async () => {
    expect(await shownOf(5, of('orange'))).toStrictEqual(['classic', 'orange']);
  });

  it('keeps its colour when a locked one is chosen', async () => {
    expect(await shownOf(4, of('orange'))).toStrictEqual(['classic']);
  });

  it('keeps the colour chosen on the device', async () => {
    const kept: Colour[] = [];
    await lastValueFrom(
      positionColour({
        keptColour: () => of('classic'),
        keepColour: (colour) => {
          kept.push(colour);
          return of('kept');
        },
        keptContributions: () => of(withPoints(1))
      })({ choices: of('green') }).pipe(toArray())
    );
    expect(kept).toStrictEqual(['green']);
  });
});

describe('the palette', () => {
  it('lists every colour with the points it needs, unlocked up to the points', () => {
    expect(paletteAt(20)).toStrictEqual([
      { colour: 'classic', level: undefined, from: 0, unlocked: true },
      { colour: 'green', level: 'scout', from: 1, unlocked: true },
      { colour: 'orange', level: 'ferryman', from: 5, unlocked: true },
      { colour: 'violet', level: 'lookout', from: 20, unlocked: true },
      { colour: 'red', level: 'lighthouse', from: 50, unlocked: false }
    ]);
  });

  it('names the colour each level unlocks', () => {
    expect(colourOf('lookout')).toBe('violet');
  });
});
