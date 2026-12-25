import { describe, expect, it } from 'vitest';
import type { MapCovers } from '#libraries/design/map-covers';
import { guidancePadding } from './guidance-padding.presenter';

const UPRIGHT: MapCovers = {
  topBarBottom: 200,
  aboveSheet: 56,
  besideSheet: 156,
  sheet: { layout: 'bottom', height: 100 }
};

const SIDEWAYS: MapCovers = { ...UPRIGHT, besideSheet: 80, sheet: { layout: 'side', width: 400, end: 412 } };

describe('what the guidance leaves free around the arrow', () => {
  it('leaves the panel, the bar and the credits above it on a phone', () => {
    expect(guidancePadding(UPRIGHT, 844)).toStrictEqual({ top: 200, bottom: 156, left: 0, right: 0 });
  });

  it('stays below the panel on a phone, however low', () => {
    expect(guidancePadding(UPRIGHT, 400).top).toBe(200);
  });

  it('leaves nothing at the bottom until the bar knows its height', () => {
    expect(guidancePadding({ ...UPRIGHT, sheet: { layout: 'bottom', height: Number.NaN } }, 844).bottom).toBe(0);
  });

  it('leaves the panel and the credits beside the bar on a large screen', () => {
    expect(guidancePadding(SIDEWAYS, 800)).toStrictEqual({ top: 200, bottom: 80, left: 412, right: 0 });
  });

  it('keeps room for the arrow above the credits on a low screen', () => {
    expect(guidancePadding(SIDEWAYS, 320).top).toBe(120);
  });

  it('starts at the top of the lowest screens', () => {
    expect(guidancePadding(SIDEWAYS, 190).top).toBe(0);
  });
});
