import { describe, expect, it } from 'vitest';
import { drawingOf } from './pictogram-drawing';

const SVG = '<svg width="48" viewBox="0 0 24 24"><path d="M3 11h18"/></svg>';

describe('drawing of a pictogram', () => {
  it('is the path of its symbol, scaled about the centre and thickened', () => {
    expect(drawingOf({ svg: SVG, scale: 1.1, thickening: 40 })).toStrictEqual({
      path: 'M3 11h18',
      transform: 'translate(480 -480) scale(1.1) translate(-480 480)',
      thickening: 40
    });
  });

  it('has no path when its symbol holds none', () => {
    expect(drawingOf({ svg: '<svg viewBox="0 0 24 24"></svg>', scale: 1 }).path).toBeUndefined();
  });

  it('is empty without a pictogram', () => {
    expect(drawingOf(undefined)).toStrictEqual({});
  });
});
