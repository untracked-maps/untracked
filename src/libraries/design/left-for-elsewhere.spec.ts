import { describe, expect, it } from 'vitest';
import { leftForElsewhere } from './left-for-elsewhere';

type Heard = {
  readonly type: 'pointerdown' | 'focusout' | 'mousedown' | 'focusin';
  readonly at?: number;
  readonly inside?: boolean;
};

const eventOf = ({ type, at = 1000 }: Heard, path: readonly EventTarget[]): Event =>
  Object.defineProperties(new Event(type), { timeStamp: { value: at }, composedPath: { value: () => path } });

type Watched = { readonly left: true[]; readonly tell: (heard: Heard) => void; readonly stop: () => void };

const watched = (focused: boolean): Watched => {
  const page = new EventTarget();
  const root = Object.assign(new EventTarget(), {
    matches: (selector: string): boolean => focused && selector === ':focus-within'
  });
  const left: true[] = [];
  const stop = leftForElsewhere(page, () => {
    left.push(true);
  })(root);
  const tell = (heard: Heard): void => {
    const target = heard.type === 'focusout' ? root : page;
    target.dispatchEvent(eventOf(heard, heard.inside === true ? [root, page] : [page]));
  };
  return { left, tell, stop };
};

const timesLeft = (heard: readonly Heard[], focused = true): number => {
  const { left, tell } = watched(focused);
  heard.map(tell);
  return left.length;
};

describe('a part of the page that loses the focus to nothing', () => {
  it('is not left when only the keyboard closes', () => {
    expect(timesLeft([{ type: 'focusout' }])).toBe(0);
  });

  it('is not left when the keyboard closes after a press inside', () => {
    expect(
      timesLeft([
        { type: 'pointerdown', inside: true },
        { type: 'focusout', at: 1100 }
      ])
    ).toBe(0);
  });

  it('is left when a press outside takes its focus', () => {
    expect(timesLeft([{ type: 'pointerdown' }, { type: 'focusout', at: 1999 }])).toBe(1);
  });

  it('is not left when the keyboard closes long after a press outside', () => {
    expect(timesLeft([{ type: 'pointerdown' }, { type: 'focusout', at: 2000 }])).toBe(0);
  });

  it('is not left when a press inside follows one outside', () => {
    expect(
      timesLeft([{ type: 'pointerdown' }, { type: 'pointerdown', at: 1100, inside: true }, { type: 'focusout', at: 1200 }])
    ).toBe(0);
  });
});

describe('a part of the page, by the focus and by a press', () => {
  it('is left when another part gets the focus', () => {
    expect(timesLeft([{ type: 'focusin' }])).toBe(1);
  });

  it('is not left when the focus moves inside', () => {
    expect(timesLeft([{ type: 'focusin', inside: true }])).toBe(0);
  });

  it('is left by a press outside once it has no focus', () => {
    expect(timesLeft([{ type: 'mousedown' }], false)).toBe(1);
  });

  it('is not left by a press inside once it has no focus', () => {
    expect(timesLeft([{ type: 'mousedown', inside: true }], false)).toBe(0);
  });

  it('is not left by a press outside that lets it keep the focus', () => {
    expect(timesLeft([{ type: 'mousedown' }])).toBe(0);
  });

  it('is no longer watched once told to stop', () => {
    const { left, tell, stop } = watched(true);
    stop();
    tell({ type: 'focusin' });

    expect(left).toEqual([]);
  });

  it('hears a press outside before the page can keep it', () => {
    const captured: string[] = [];
    const page = Object.assign(new EventTarget(), {
      addEventListener: (type: string, _: EventListener, options?: AddEventListenerOptions): void => {
        captured.push(...(options?.capture === true ? [type] : []));
      }
    });
    leftForElsewhere(page, () => undefined)(Object.assign(new EventTarget(), { matches: () => true }));

    expect(captured).toEqual(['pointerdown']);
  });
});
