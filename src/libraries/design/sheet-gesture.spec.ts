import { from, lastValueFrom, toArray } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import {
  type SheetEvent,
  sheetLowered,
  sheetMeasured,
  sheetMoved,
  sheetOpened,
  sheetReleased,
  sheetTouched
} from './sheet-events';
import { type Sheet, sheetClosed, sheetHeight, sheetOf, sheetRaised } from './sheet-gesture';
import type { SheetHeights, SheetStop } from './sheet-heights';

const TALL: SheetHeights = { strip: 150, peek: 150, half: 388, full: 780 };
const SHORT: SheetHeights = { strip: 150, peek: 150, half: 300, full: 300 };
const GRIP: SheetEvent = { kind: 'gripped' };

const sheetAfter = (events: readonly SheetEvent[], opening: SheetStop): Promise<Sheet> =>
  lastValueFrom(
    sheetOf(from<SheetEvent[]>([{ kind: 'opened', stop: opening }, { kind: 'measured', heights: TALL }, ...events]))
  );

const stopAfter = async (events: readonly SheetEvent[], opening: SheetStop = 'peek'): Promise<SheetStop> =>
  (await sheetAfter(events, opening)).stop;

describe('a sheet', () => {
  it('has no height before it is measured', async () => {
    expect(sheetHeight(await lastValueFrom(sheetOf(from([]))))).toBe(0);
  });

  it('opens at the height asked', async () => {
    expect(sheetHeight(await sheetAfter([], 'half'))).toBe(388);
  });

  it('settles on the half stop when measured too short to be full', async () => {
    await expect(stopAfter([{ kind: 'measured', heights: SHORT }], 'full')).resolves.toBe('half');
  });

  it('follows its content when it is measured again', async () => {
    expect(sheetHeight(await sheetAfter([{ kind: 'measured', heights: SHORT }], 'half'))).toBe(300);
  });

  it('opens full before it is measured, then stays full', async () => {
    await expect(
      lastValueFrom(
        sheetOf(
          from<SheetEvent[]>([
            { kind: 'opened', stop: 'full' },
            { kind: 'measured', heights: TALL }
          ])
        )
      )
    ).resolves.toHaveProperty('stop', 'full');
  });

  it('goes back to its opening height when its content changes', async () => {
    await expect(stopAfter([GRIP, { kind: 'opened', stop: 'peek' }])).resolves.toBe('peek');
  });
});

describe('the grip', () => {
  it('grows a peeking sheet to full', async () => {
    await expect(stopAfter([GRIP])).resolves.toBe('full');
  });

  it('grows a half sheet to full', async () => {
    await expect(stopAfter([GRIP], 'half')).resolves.toBe('full');
  });

  it('reduces a full sheet to half', async () => {
    await expect(stopAfter([GRIP], 'full')).resolves.toBe('half');
  });

  it('leaves a sheet too short to be full on its half stop', async () => {
    await expect(stopAfter([{ kind: 'measured', heights: SHORT }, GRIP])).resolves.toBe('half');
  });
});

describe('a sheet asked down', () => {
  it('goes down to the stop asked', async () => {
    await expect(stopAfter([sheetLowered('half')], 'full')).resolves.toBe('half');
  });

  it('never goes up to it', async () => {
    await expect(stopAfter([sheetLowered('half')], 'peek')).resolves.toBe('peek');
  });

  it('stays on a stop as tall as the one asked', async () => {
    await expect(
      stopAfter([{ kind: 'measured', heights: { ...TALL, peek: 388 } }, sheetLowered('peek')], 'half')
    ).resolves.toBe('half');
  });

  it('leaves the finger that dragged it', async () => {
    const touch = sheetTouched({ clientX: 0, clientY: 0 }, { time: 0, sideways: false, scrolled: false });

    expect(
      (await sheetAfter([touch, sheetMoved({ clientX: 0, clientY: 100 }), sheetLowered('half')], 'full')).drag
    ).toBeUndefined();
  });
});

describe('the wheel', () => {
  it('grows the sheet to full', async () => {
    await expect(stopAfter([{ kind: 'wheeled' }])).resolves.toBe('full');
  });

  it('keeps a full sheet full', async () => {
    await expect(stopAfter([{ kind: 'wheeled' }], 'full')).resolves.toBe('full');
  });
});

describe('the closing of a sheet', () => {
  const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));
  const Open: Sheet = { stop: 'peek', heights: TALL, closing: false, drag: undefined };
  const Closing: Sheet = { ...Open, closing: true };

  it('is told 180 ms after it starts, once', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const sheet$ = cold('a-c-c', { a: Open, c: Closing });

      expectObservable(sheetClosed(sheet$)).toBe('-- 180ms (c|)', { c: Closing });
    });
  });
});

describe('the events of a sheet', () => {
  it('tell the heights measured', () => {
    expect(sheetMeasured(TALL)).toEqual({ kind: 'measured', heights: TALL });
  });

  it('tell the stop the sheet opens at', () => {
    expect(sheetOpened('half')).toEqual({ kind: 'opened', stop: 'half' });
  });

  it('tell the stop the sheet is asked down to', () => {
    expect(sheetLowered('peek')).toEqual({ kind: 'lowered', stop: 'peek' });
  });

  it('tell where and when the finger touches the sheet', () => {
    expect(sheetTouched({ clientX: 10, clientY: 400 }, { time: 1000, sideways: false, scrolled: true })).toEqual({
      kind: 'touched',
      x: 10,
      y: 400,
      time: 1000,
      sideways: false,
      scrolled: true
    });
  });

  it('tell where the finger moves', () => {
    expect(sheetMoved({ clientX: 12, clientY: 380 })).toEqual({ kind: 'moved', x: 12, y: 380 });
  });

  it('tell when the finger lets go and whether the sheet may close', () => {
    expect(sheetReleased(1200, true)).toEqual({ kind: 'released', time: 1200, closable: true });
  });
});

const raisesAfter = async (events: readonly SheetEvent[]): Promise<readonly number[]> =>
  (
    await lastValueFrom(sheetRaised(from<SheetEvent[]>([sheetOpened('peek'), sheetMeasured(TALL), ...events])).pipe(toArray()))
  ).map(sheetHeight);

describe('a sheet raised by the visitor', () => {
  it('tells it once its grip is touched', async () => {
    await expect(raisesAfter([GRIP])).resolves.toEqual([780]);
  });

  it('tells it when the finger pulls it up', async () => {
    const pulled = [
      sheetTouched({ clientX: 0, clientY: 600 }, { time: 0, sideways: false, scrolled: false }),
      sheetMoved({ clientX: 0, clientY: 500 })
    ];
    await expect(raisesAfter(pulled)).resolves.toEqual([250]);
  });

  it('tells nothing when it goes down', async () => {
    await expect(raisesAfter([GRIP, GRIP])).resolves.toEqual([780]);
  });

  it('tells nothing when its height stays the same', async () => {
    await expect(raisesAfter([sheetLowered('peek')])).resolves.toEqual([]);
  });

  it('tells nothing when its content grows', async () => {
    await expect(raisesAfter([sheetMeasured({ ...TALL, peek: 200 })])).resolves.toEqual([]);
  });

  it('tells nothing when it opens higher by itself', async () => {
    await expect(raisesAfter([sheetOpened('half')])).resolves.toEqual([]);
  });
});
