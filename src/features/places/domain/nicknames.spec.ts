import { describe, expect, it } from 'vitest';
import { nicknameOf } from './nicknames';

describe('a nickname', () => {
  it('names an animal and a place', () => {
    expect(nicknameOf(0, 0)).toBe('Héron du canal');
  });
  it('picks the animal and the place by their draws', () => {
    expect(nicknameOf(0.15, 0.2)).toBe('Renard des toits');
  });
  it('picks the last words for the highest draws', () => {
    expect(nicknameOf(0.999, 0.999)).toBe('Martinet du square');
  });
  it('names nothing out of its words', () => {
    expect(nicknameOf(1, 1)).toBe(' ');
  });
});
