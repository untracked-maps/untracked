import { Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { trackpadOverlay } from './trackpad-moves';

type SlidMap = Parameters<typeof trackpadOverlay>[0];

type Wheel = Parameters<Parameters<SlidMap['on']>[1]>[0];

type Turn = Partial<Omit<Wheel['originalEvent'], 'preventDefault'>>;

const NOTHING_HELD = { ctrlKey: false, metaKey: false, deltaMode: 0, deltaX: 0, deltaY: 0 };

const doneOn = (turn: Turn): readonly unknown[] => {
  const wheels = new Subject<Wheel>();
  const done: unknown[] = [];
  const told = (item: unknown): void => {
    done.push(item);
  };
  const map: SlidMap = {
    on: (type, listener) => wheels.subscribe((wheel) => (type === 'wheel' ? listener(wheel) : undefined)),
    off: () => undefined,
    panBy: ([right, down], { duration }, { originalEvent }) =>
      told({ right, down, duration, asVisitor: originalEvent !== undefined })
  };
  const subscription = trackpadOverlay(map).subscribe();
  wheels.next({
    originalEvent: { ...NOTHING_HELD, ...turn, preventDefault: () => told('page kept still') },
    preventDefault: () => told('zoom kept still')
  });
  subscription.unsubscribe();
  return done;
};

const slid = (right: number, down: number): readonly unknown[] => [
  'zoom kept still',
  'page kept still',
  { right, down, duration: 0, asVisitor: true }
];

describe('two fingers sliding on a trackpad', () => {
  it('move the map as far, at once, as the visitor, and neither zoom it nor scroll the page', () => {
    expect(doneOn({ deltaX: 6, deltaY: 4, wheelDeltaY: -12 })).toEqual(slid(6, 4));
  });

  it('move the map sideways', () => {
    expect(doneOn({ deltaX: -3 })).toEqual(slid(-3, 0));
  });

  it('move the map up or down on macOS, even as far as a notch', () => {
    expect(doneOn({ deltaY: 40, wheelDeltaY: -120 })).toEqual(slid(0, 40));
  });

  it('move the map up or down on Windows, by less than a notch', () => {
    expect(doneOn({ deltaY: 5, wheelDeltaY: -6 })).toEqual(slid(0, 5));
  });
});

describe('a gesture left to the zoom of the map', () => {
  it('is a pinch on a trackpad', () => {
    expect(doneOn({ ctrlKey: true, deltaY: 3, wheelDeltaY: -9 })).toEqual([]);
  });

  it('is a slide with the command key held', () => {
    expect(doneOn({ metaKey: true, deltaY: 3, wheelDeltaY: -9 })).toEqual([]);
  });

  it('is a turn of the wheel counted in lines', () => {
    expect(doneOn({ deltaMode: 1, deltaY: 3, wheelDeltaY: -9 })).toEqual([]);
  });

  it('is a notch of a wheel', () => {
    expect(doneOn({ deltaY: 100, wheelDeltaY: -120 })).toEqual([]);
  });

  it('is several notches of a wheel at once', () => {
    expect(doneOn({ deltaY: -200, wheelDeltaY: 240 })).toEqual([]);
  });

  it('is a notch of a wheel on macOS', () => {
    expect(doneOn({ deltaY: 4.000_244_140_625, wheelDeltaY: -12 })).toEqual([]);
  });

  it('is a turn of the wheel in a browser that does not count notches', () => {
    expect(doneOn({ deltaY: 100 })).toEqual([]);
  });
});
