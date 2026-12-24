import { BehaviorSubject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { fingerWatched } from './finger-used';

const pressedWith = (pointerType: string): Event => Object.assign(new Event('pointerdown'), { pointerType });

type Watched = { readonly root: EventTarget; readonly used: BehaviorSubject<boolean>; readonly left: () => void };

const watched = (before: boolean): Watched => {
  const root = new EventTarget();
  const used = new BehaviorSubject(before);
  return { root, used, left: fingerWatched(used)(root) };
};

const usedOnce = (before: boolean, event: Event): boolean => {
  const { root, used } = watched(before);
  root.dispatchEvent(event);
  return used.value;
};

describe('what the visitor uses', () => {
  it('is a finger once the screen is touched', () => {
    expect(usedOnce(false, pressedWith('touch'))).toBe(true);
  });

  it('is not a finger once a mouse presses', () => {
    expect(usedOnce(true, pressedWith('mouse'))).toBe(false);
  });

  it('is not a finger once a key is pressed', () => {
    expect(usedOnce(true, new Event('keydown'))).toBe(false);
  });

  it('is no longer told once nothing watches', () => {
    const { root, used, left } = watched(false);
    left();
    root.dispatchEvent(pressedWith('touch'));

    expect(used.value).toBe(false);
  });
});
