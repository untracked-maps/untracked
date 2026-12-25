import { describe, expect, it } from 'vitest';
import { type isSecondTouch, secondTouchDropped } from './second-touch';

type Touch = Parameters<typeof isSecondTouch>[0];

const FIRST: Touch = { timeStamp: 1000, clientX: 100, clientY: 200 };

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
  page.dispatchEvent(eventAt('mousedown', FIRST, [root]));
  return { page, root, left };
};

const watchedFromOutside = (): Watched => {
  const page = pageHeardWhileCapturing();
  const root = new EventTarget();
  const left = secondTouchDropped(page)(root);
  page.dispatchEvent(eventAt('mousedown', FIRST, []));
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

  it.each(['mousedown', 'mouseup'])('is kept from the page with its %s', (type) => {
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

describe('a window that opens under a press', () => {
  it('is kept from the second touch', () => {
    const { page, root } = watchedFromOutside();

    expect(clickedOn(page, {}, [root])).toEqual({ prevented: true, stopped: true });
  });

  it('stays open when the second touch asks it to close', () => {
    const { page, root } = watchedFromOutside();
    heardOn(page, 'mousedown', {}, [root]);

    expect(heardOn(page, 'cancel', { timeStamp: 1999 }, [root])).toEqual({ prevented: true, stopped: true });
  });

  it('closes when a key asks it a second after a second touch', () => {
    const { page, root } = watchedFromOutside();
    heardOn(page, 'mousedown', {}, [root]);

    expect(heardOn(page, 'cancel', { timeStamp: 2000 }, [root])).toEqual(HEARD);
  });

  it('closes when a key asks it without a second touch', () => {
    const { page, root } = watchedFromOutside();

    expect(heardOn(page, 'cancel', {}, [root])).toEqual(HEARD);
  });

  it('hears a second touch again once pressed elsewhere', () => {
    const { page, root } = watchedFromOutside();
    heardOn(page, 'mousedown', { clientX: 400 }, [root]);

    expect(clickedOn(page, {}, [root])).toEqual(HEARD);
  });
});

describe('a click with no press of a finger before it', () => {
  it('is heard when it comes first', () => {
    const page = pageHeardWhileCapturing();
    secondTouchDropped(page)(new EventTarget());

    expect(clickedOn(page, {})).toEqual(HEARD);
  });

  it('is heard when a key clicked before it', () => {
    const page = pageHeardWhileCapturing();
    const root = new EventTarget();
    secondTouchDropped(page)(root);
    clickedOn(page, {});

    expect(clickedOn(page, {}, [root])).toEqual(HEARD);
  });

  it('is heard when a tool pressed without a place on the screen', () => {
    const page = pageHeardWhileCapturing();
    const nowhere = { clientX: 0, clientY: 0 };
    const root = new EventTarget();
    secondTouchDropped(page)(root);
    page.dispatchEvent(eventAt('mousedown', { ...FIRST, ...nowhere }, [root]));

    expect(clickedOn(page, nowhere)).toEqual(HEARD);
  });
});
