import { describe, expect, it } from 'vitest';
import { drawingOf } from './place-drawings';

describe('the drawing of a family of places', () => {
  it('gives its colour and pictogram', () => {
    expect(drawingOf('nature').colour).toBe('#3E8E52');
  });

  it('gives the path of its pictogram', () => {
    expect(drawingOf('none').pictogram).toBe('M12 8.2a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6z');
  });
});
