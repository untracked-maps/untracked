import { describe, expect, it } from 'vitest';
import { roomBehindKeyboard, viewportOf } from './behind-keyboard';

const LIST = { top: 130, tallest: 510, content: 480 };

const seenThrough = (height: number, scale = 1): ReturnType<typeof viewportOf> =>
  Object.assign(new EventTarget(), { height, offsetTop: 0, scale });

describe('the room left under a list for the keyboard', () => {
  it('is what the keyboard hides of the tallest list', () => {
    expect(roomBehindKeyboard(LIST, seenThrough(466))).toBe(174);
  });

  it('is nothing for a list that ends above the keyboard', () => {
    expect(roomBehindKeyboard({ ...LIST, content: 336 }, seenThrough(466))).toBe(0);
  });

  it('is nothing for a list longer than its box while the whole box is seen', () => {
    expect(roomBehindKeyboard({ ...LIST, content: 900 }, seenThrough(850))).toBe(0);
  });

  it('is nothing when only a zoom makes the viewport shorter', () => {
    expect(roomBehindKeyboard(LIST, seenThrough(425, 2))).toBe(0);
  });

  it('is nothing in a browser that does not tell what it shows', () => {
    expect(roomBehindKeyboard(LIST, viewportOf({ visualViewport: null }))).toBe(0);
  });
});

describe('the viewport', () => {
  it('is the one the browser tells', () => {
    const told = seenThrough(466);
    expect(viewportOf({ visualViewport: told })).toBe(told);
  });

  it('is not shifted in a browser that does not tell it', () => {
    expect(viewportOf({ visualViewport: null }).offsetTop).toBe(0);
  });

  it('is not zoomed in a browser that does not tell it', () => {
    expect(viewportOf({ visualViewport: null }).scale).toBe(1);
  });
});
