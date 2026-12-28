import { describe, expect, it } from 'vitest';
import { heldPage, type Scroller } from './held-page';

type Point = readonly [clientX: number, clientY: number];

const touching = (type: string, points: readonly Point[]): Event =>
  Object.assign(new Event(type, { cancelable: true }), {
    touches: points.map(([clientX, clientY]) => ({ clientX, clientY }))
  });

const START: Point = [100, 300];

const UP: Point = [100, 260];

const DOWN: Point = [100, 340];

const LONG: Scroller = { scrollTop: 50, scrollHeight: 600, clientHeight: 300 };

const AT_THE_TOP: Scroller = { ...LONG, scrollTop: 0 };

const AT_THE_END: Scroller = { ...LONG, scrollTop: 299.5 };

const ONE_PIXEL_LEFT: Scroller = { ...LONG, scrollTop: 299 };

type Swipe = {
  readonly from?: readonly Point[];
  readonly to: readonly Point[];
  readonly over?: readonly Scroller[];
  readonly sideways?: boolean;
  readonly zoom?: number;
};

const isHeld = ({ from = [START], to, over = [], sideways = false, zoom = 1 }: Swipe): boolean => {
  const page = new EventTarget();
  heldPage(page, { scrollersOf: () => over, scrollsSideways: () => sideways, zoom: () => zoom })();
  page.dispatchEvent(touching('touchstart', from));
  const move = touching('touchmove', to);
  page.dispatchEvent(move);
  return move.defaultPrevented;
};

const heardOptions = (): ReadonlyMap<string, unknown> => {
  const options = new Map<string, unknown>();
  const page = Object.assign(new EventTarget(), {
    addEventListener: (type: string, listener: EventListener, asked: unknown): void => {
      options.set(type, asked);
      listener(touching(type, [START]));
    }
  });
  heldPage(page, { scrollersOf: () => [], scrollsSideways: () => false, zoom: () => 1 })();
  return options;
};

describe('a page held in place', () => {
  it('does not follow a finger where nothing scrolls', () => {
    expect(isHeld({ to: [UP] })).toBe(true);
  });

  it('lets a list scroll up', () => {
    expect(isHeld({ to: [DOWN], over: [LONG] })).toBe(false);
  });

  it('lets a list scroll down', () => {
    expect(isHeld({ to: [UP], over: [LONG] })).toBe(false);
  });

  it('does not follow a finger going down on a list at its top', () => {
    expect(isHeld({ to: [DOWN], over: [AT_THE_TOP] })).toBe(true);
  });

  it('does not follow a finger going up on a list at its end', () => {
    expect(isHeld({ to: [UP], over: [AT_THE_END] })).toBe(true);
  });

  it('lets a list scroll its last pixel', () => {
    expect(isHeld({ to: [UP], over: [ONE_PIXEL_LEFT] })).toBe(false);
  });

  it('lets a list scroll in a box that cannot', () => {
    expect(isHeld({ to: [UP], over: [AT_THE_END, LONG] })).toBe(false);
  });
});

describe('a swipe to the side on a page held in place', () => {
  it('lets a row scroll to the side', () => {
    expect(isHeld({ to: [[160, 310]], sideways: true })).toBe(false);
  });

  it('lets a row scroll to the other side', () => {
    expect(isHeld({ to: [[40, 290]], sideways: true })).toBe(false);
  });

  it('does not follow a finger going to the side where nothing scrolls so', () => {
    expect(isHeld({ to: [[160, 310]] })).toBe(true);
  });

  it('does not follow a finger going up on a row that scrolls to the side', () => {
    expect(isHeld({ to: [UP], sideways: true })).toBe(true);
  });

  it('does not follow a finger going as much up as to the side', () => {
    expect(isHeld({ to: [[140, 260]], sideways: true })).toBe(true);
  });
});

describe('a gesture that is no swipe on a page held in place', () => {
  it('leaves a finger that has not moved alone', () => {
    expect(isHeld({ to: [START] })).toBe(false);
  });

  it('lets two fingers zoom', () => {
    expect(isHeld({ from: [START, UP], to: [START, DOWN] })).toBe(false);
  });

  it('lets a second finger join to zoom', () => {
    expect(isHeld({ to: [DOWN, START] })).toBe(false);
  });

  it('leaves the finger left after a zoom alone', () => {
    expect(isHeld({ from: [START, UP], to: [DOWN] })).toBe(false);
  });

  it('can be moved once zoomed', () => {
    expect(isHeld({ to: [UP], zoom: 1.5 })).toBe(false);
  });

  it('is still held at the least zoom', () => {
    expect(isHeld({ to: [UP], zoom: 1.01 })).toBe(true);
  });
});

describe('what holds a page', () => {
  it('hears a touch before the page does, without delaying it', () => {
    expect(heardOptions().get('touchstart')).toEqual({ capture: true, passive: true });
  });

  it('hears a move before the page does, able to refuse it', () => {
    expect(heardOptions().get('touchmove')).toEqual({ capture: true, passive: false });
  });

  it('listens to the moves before the first touch, or Safari would ignore its refusal', () => {
    const heard: string[] = [];
    const page = Object.assign(new EventTarget(), {
      addEventListener: (type: string): void => {
        heard.push(type);
      }
    });
    heldPage(page, { scrollersOf: () => [], scrollsSideways: () => false, zoom: () => 1 })();

    expect(new Set(heard)).toEqual(new Set(['touchmove', 'touchstart']));
  });

  it('sets it free once let go', () => {
    const page = new EventTarget();
    heldPage(page, { scrollersOf: () => [], scrollsSideways: () => false, zoom: () => 1 })()();
    page.dispatchEvent(touching('touchstart', [START]));
    const move = touching('touchmove', [UP]);
    page.dispatchEvent(move);

    expect(move.defaultPrevented).toBe(false);
  });
});
