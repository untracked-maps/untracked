import { describe, expect, it } from 'vitest';
import { badgePictureId, badgePictures } from './badge-pictures';

const OPACITY = 3;

const CHANNELS = 4;

const EDGE = 191;

const opacityAt = (shape: Parameters<typeof badgePictureId>[0], column: number, row: number): number => {
  const { width = 0, data } = badgePictures()[badgePictureId(shape)] ?? {};
  return data?.at((row * width + column) * CHANNELS + OPACITY) ?? Number.NaN;
};

describe('badge pictures', () => {
  it.each([
    ['circle', 28, 28],
    ['square', 26, 26],
    ['rectangle', 34, 24]
  ] as const)('give the %s its size', (shape, width, height) => {
    const { data, ...size } = badgePictures()[badgePictureId(shape)] ?? {};

    expect({ ...size, length: data?.length }).toStrictEqual({ width, height, length: width * height * CHANNELS });
  });

  it.each([
    ['circle', 14, 14],
    ['square', 13, 13],
    ['rectangle', 17, 12]
  ] as const)('fill the middle of the %s', (shape, column, row) => {
    expect(opacityAt(shape, column, row)).toBe(255);
  });

  it.each([
    ['circle', 'left', 4, 14],
    ['circle', 'bottom', 14, 23],
    ['square', 'left', 4, 13],
    ['square', 'bottom', 13, 21],
    ['rectangle', 'left', 4, 12],
    ['rectangle', 'bottom', 17, 19]
  ] as const)('fill the %s up to its %s edge', (shape, _, column, row) => {
    expect(opacityAt(shape, column, row)).toBeGreaterThan(EDGE);
  });

  it.each([
    ['circle', 'left', 3, 14],
    ['circle', 'bottom', 14, 24],
    ['square', 'left', 3, 13],
    ['square', 'bottom', 13, 22],
    ['rectangle', 'left', 3, 12],
    ['rectangle', 'bottom', 17, 20]
  ] as const)('leave out, for the %s, what lies beyond its %s edge', (shape, _, column, row) => {
    expect(opacityAt(shape, column, row)).toBeLessThan(EDGE);
  });

  it('round the corners of the square', () => {
    expect(opacityAt('square', 4, 4)).toBeLessThan(EDGE);
  });

  it('fade by one eighth of the opacity for each pixel away from the edge', () => {
    expect([12, 3, 2, 1].map((column) => opacityAt('square', column, 13))).toStrictEqual([255, 175, 143, 112]);
  });
});
