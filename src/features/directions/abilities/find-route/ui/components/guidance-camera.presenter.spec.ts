import { describe, expect, it } from 'vitest';
import type { Follow } from './guidance.presenter';
import { cameraOf, glideMillisOf, placedAt } from './guidance-camera.presenter';

const START = { longitude: 2.34, latitude: 48.85 };
const EAST_100_M = { longitude: 2.341_367, latitude: 48.85 };
const NORTH_2_KM = { longitude: 2.34, latitude: 48.867_966 };

const follow = (at: Follow['at'], heading: number): Follow => ({ at, heading, zoom: 17.6 });

describe('the camera of the guidance', () => {
  it('looks at the arrow', () => {
    expect(cameraOf(follow(START, 90), 0).center).toEqual({ lng: 2.34, lat: 48.85 });
  });

  it('turns the map towards the way of the step', () => {
    expect(cameraOf(follow(START, 90), 0).bearing).toBe(90);
  });

  it('tilts the map', () => {
    expect(cameraOf(follow(START, 90), 0).pitch).toBe(50);
  });

  it('comes as close as the mode asks', () => {
    expect(cameraOf(follow(START, 90), 0).zoom).toBe(17.6);
  });

  it('moves for as long as the arrow glides', () => {
    expect(cameraOf(follow(START, 90), 700).duration).toBe(700);
  });
});

describe('the glide of the arrow', () => {
  it('is immediate on the first step', () => {
    expect(glideMillisOf({ from: undefined, to: follow(START, 90) })).toBe(0);
  });

  it('lasts at least 0.3 s', () => {
    expect(glideMillisOf({ from: follow(START, 90), to: follow(EAST_100_M, 0) })).toBe(300);
  });

  it('lasts longer over a longer step', () => {
    expect(glideMillisOf({ from: follow(START, 90), to: follow({ longitude: 2.345, latitude: 48.85 }, 0) })).toBeCloseTo(
      733,
      -1
    );
  });

  it('lasts at most 2 s', () => {
    expect(glideMillisOf({ from: follow(START, 0), to: follow(NORTH_2_KM, 90) })).toBe(2000);
  });
});

describe('the arrow while it glides', () => {
  it('stands on the first step without gliding', () => {
    expect(placedAt({ from: undefined, to: follow(START, 90) }, 0)).toEqual({ at: START, rotation: 90 });
  });

  it('goes halfway at half the glide', () => {
    expect(placedAt({ from: follow(START, 90), to: follow(NORTH_2_KM, 0) }, 0.5).at).toEqual({
      longitude: 2.34,
      latitude: 48.858_983
    });
  });

  it('turns left by the shortest way', () => {
    expect(placedAt({ from: follow(START, 90), to: follow(NORTH_2_KM, 0) }, 1).rotation).toBe(0);
  });

  it('turns from north to west by the left', () => {
    expect(placedAt({ from: follow(START, 0), to: follow(NORTH_2_KM, -90) }, 1).rotation).toBe(-90);
  });

  it('turns from west to north by the right', () => {
    expect(placedAt({ from: follow(START, -90), to: follow(NORTH_2_KM, 0) }, 1).rotation).toBe(0);
  });

  it('turns across south by the shortest way', () => {
    expect(placedAt({ from: follow(START, 170), to: follow(NORTH_2_KM, -170) }, 1).rotation).toBe(190);
  });

  it('turns half of the way at half the glide', () => {
    expect(placedAt({ from: follow(START, 90), to: follow(NORTH_2_KM, 0) }, 0.5).rotation).toBe(45);
  });
});
