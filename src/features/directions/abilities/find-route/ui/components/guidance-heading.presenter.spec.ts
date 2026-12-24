import { describe, expect, it } from 'vitest';
import { headingAt } from './guidance-heading.presenter';

const CENTRE = { longitude: 2, latitude: 0 };
const NORTH = { longitude: 2, latitude: 1 };
const EAST = { longitude: 3, latitude: 0 };

const STILL = { from: CENTRE, at: CENTRE };
const TO_NORTH = { from: CENTRE, at: NORTH };
const TO_EAST = { from: CENTRE, at: EAST };
const TO_SOUTH = { from: NORTH, at: CENTRE };

describe('the heading of the map at a step', () => {
  it('is the way of the step', () => {
    expect(headingAt([TO_SOUTH, TO_EAST, TO_NORTH], TO_EAST)).toBe(90);
  });

  it('is the way of a step due south', () => {
    expect(headingAt([TO_EAST, TO_SOUTH], TO_SOUTH)).toBe(180);
  });

  it('is the way of the next step that moves, at a step on the spot', () => {
    expect(headingAt([TO_NORTH, STILL, { ...STILL }, TO_EAST, TO_SOUTH], STILL)).toBe(90);
  });

  it('stays the way of the last step that moved, at the end on the spot', () => {
    expect(headingAt([TO_NORTH, TO_EAST, STILL], STILL)).toBe(90);
  });

  it('is north on a route that never moves', () => {
    expect(headingAt([STILL], STILL)).toBe(0);
  });
});
