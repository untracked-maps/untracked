import { describe, expect, it } from 'vitest';
import { isSecondTouch, secondTouchDropped } from './second-touch';

type Touch = Parameters<typeof isSecondTouch>[0];

const FIRST: Touch = { timeStamp: 1000, clientX: 100, clientY: 200 };

const followedBy = (second: Partial<Touch>): boolean => isSecondTouch(FIRST, { ...FIRST, timeStamp: 1100, ...second }, 300);

describe('the second touch of a double touch', () => {
  it('comes soon, at the same point', () => {
    expect(followedBy({})).toBe(true);
  });

  it('comes before the time is up', () => {
    expect(followedBy({ timeStamp: 1299 })).toBe(true);
  });

  it('is a touch of its own once the time is up', () => {
    expect(followedBy({ timeStamp: 1300 })).toBe(false);
  });

  it('lands within 30 pixels in every direction', () => {
    expect(followedBy({ clientX: 118, clientY: 176 })).toBe(true);
  });

  it('is a touch of its own farther across', () => {
    expect(followedBy({ clientX: 131 })).toBe(false);
  });

  it('is a touch of its own farther up', () => {
    expect(followedBy({ clientY: 169 })).toBe(false);
  });
});

type Click = { readonly prevented: boolean; readonly stopped: boolean };

const HEARD: Click = { prevented: false, stopped: false };

const eventAt = (type: string, { timeStamp, clientX, clientY }: Touch, path: readonly EventTarget[]): Event =>
  Object.defineProperties(new Event(type, { cancelable: true }), {
    timeStamp: { value: timeStamp },
    ...(type.startsWith('touch')
      ? { changedTouches: { value: [{ clientX, clientY }], configurable: true } }
      : { clientX: { value: clientX }, clientY: { value: clientY } }),
    composedPath: { value: () => path }
  });

const pageHeardWhileCapturing = (): EventTarget => {
  const page = new EventTarget();
  return Object.assign(new EventTarget(), {
    addEventListener: (type: string, listener: EventListener, options?: AddEventListenerOptions) =>
      options?.capture === true ? page.addEventListener(type, listener) : undefined,
    removeEventListener: (type: string, listener: EventListener) => page.removeEventListener(type, listener),
    dispatchEvent: (event: Event) => page.dispatchEvent(event)
  });
};

type Watched = { readonly page: EventTarget; readonly root: EventTarget; readonly left: () => void };

const watched = (): Watched => {
  const page = pageHeardWhileCapturing();
  const root = new EventTarget();
  const left = secondTouchDropped(page)(root);
  root.dispatchEvent(eventAt('mousedown', FIRST, [root]));
  return { page, root, left };
};

const heardOn = (page: EventTarget, type: string, second: Partial<Touch>, path: readonly EventTarget[] = []): Click => {
  const heard = eventAt(type, { ...FIRST, timeStamp: 1499, ...second }, path);
  page.dispatchEvent(heard);
  return { prevented: heard.defaultPrevented, stopped: heard.cancelBubble };
};

const clickedOn = (page: EventTarget, second: Partial<Touch>, path: readonly EventTarget[] = []): Click =>
  heardOn(page, 'click', second, path);

describe('a click that follows a press', () => {
  it('is kept from the page when it is the second touch, elsewhere', () => {
    expect(clickedOn(watched().page, {})).toEqual({ prevented: true, stopped: true });
  });

  it.each(['mousedown', 'mouseup', 'dblclick'])('is kept from the page with its %s', (type) => {
    expect(heardOn(watched().page, type, {})).toEqual({ prevented: true, stopped: true });
  });

  it.each(['touchstart', 'touchend'])('is kept from the page with the %s of its finger', (type) => {
    expect(heardOn(watched().page, type, {})).toEqual({ prevented: false, stopped: true });
  });

  it('is heard when its finger lands farther', () => {
    expect(heardOn(watched().page, 'touchstart', { clientX: 400 })).toEqual(HEARD);
  });

  it('is heard when another finger lands farther with it', () => {
    const { page } = watched();
    const pinch = Object.defineProperty(eventAt('touchstart', { ...FIRST, timeStamp: 1499 }, []), 'changedTouches', {
      value: [FIRST, { ...FIRST, clientX: 400 }]
    });
    page.dispatchEvent(pinch);

    expect(pinch.cancelBubble).toBe(false);
  });

  it('is heard once half a second has passed', () => {
    expect(clickedOn(watched().page, { timeStamp: 1500 })).toEqual(HEARD);
  });

  it('is heard where the press was', () => {
    const { page, root } = watched();

    expect(clickedOn(page, {}, [root])).toEqual(HEARD);
  });

  it('is heard once nothing watches any more', () => {
    const { page, left } = watched();
    left();

    expect(clickedOn(page, {})).toEqual(HEARD);
  });
});

describe('a click that a busy device sends late', () => {
  it('is kept from the page when it ends a double touch kept from it', () => {
    const { page } = watched();
    clickedOn(page, {});

    expect(heardOn(page, 'dblclick', { timeStamp: 1807 })).toEqual({ prevented: true, stopped: true });
  });

  it('is heard when it ends a double touch that was heard', () => {
    const { page } = watched();
    clickedOn(page, { timeStamp: 1500 });

    expect(heardOn(page, 'dblclick', { timeStamp: 1700 })).toEqual(HEARD);
  });

  it('is heard when no touch came before it', () => {
    expect(heardOn(watched().page, 'dblclick', { timeStamp: 1807 })).toEqual(HEARD);
  });

  it('is heard when it ends nothing', () => {
    const { page } = watched();
    clickedOn(page, {});

    expect(clickedOn(page, { timeStamp: 1807 })).toEqual(HEARD);
  });
});
