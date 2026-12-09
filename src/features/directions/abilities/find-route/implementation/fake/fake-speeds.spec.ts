import { describe, expect, it } from 'vitest';
import { metresPerMinute } from './fake-speeds';

const NOW = new Date('2026-12-09T10:00:00Z');

describe('the speeds of the fake service', () => {
  it('rides at 250 metres a minute without a speed asked', () => {
    expect(metresPerMinute('bike', { at: NOW, arriveBy: false })).toBe(250);
  });

  it('rides at the speed asked, in metres a second', () => {
    expect(metresPerMinute('bike', { at: NOW, arriveBy: false, cyclingSpeed: 5 })).toBe(300);
  });

  it('walks at its own speed whatever the speed of the bike', () => {
    expect(metresPerMinute('walk', { at: NOW, arriveBy: false, cyclingSpeed: 5 })).toBe(80);
  });
});
