import { describe, expect, it } from 'vitest';
import { tabReached } from './tabs.presenter';

describe('the tab reached from the keyboard', () => {
  it('is the next one with the right arrow', () => {
    expect(tabReached('ArrowRight', 1, 4)).toBe(2);
  });

  it('is the first one with the right arrow from the last', () => {
    expect(tabReached('ArrowRight', 3, 4)).toBe(0);
  });

  it('is the previous one with the left arrow', () => {
    expect(tabReached('ArrowLeft', 2, 4)).toBe(1);
  });

  it('is the last one with the left arrow from the first', () => {
    expect(tabReached('ArrowLeft', 0, 4)).toBe(3);
  });

  it('is the first one with Home', () => {
    expect(tabReached('Home', 2, 4)).toBe(0);
  });

  it('is the last one with End', () => {
    expect(tabReached('End', 1, 4)).toBe(3);
  });

  it('is none with another key', () => {
    expect(tabReached('Enter', 1, 4)).toBeUndefined();
  });
});
