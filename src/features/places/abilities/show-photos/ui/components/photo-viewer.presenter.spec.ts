import { describe, expect, it } from 'vitest';
import { hasNext, hasPrevious, slideAt } from './photo-viewer.presenter';

describe('the slide shown in the viewer', () => {
  it('is the one the track is scrolled to', () => {
    expect(slideAt(800, 400)).toBe(2);
  });

  it('is the nearest one while the track is between two', () => {
    expect(slideAt(620, 400)).toBe(2);
  });
});

describe('the previous photo', () => {
  it('is offered after the first one', () => {
    expect(hasPrevious(1)).toBe(true);
  });

  it('is not offered on the first one', () => {
    expect(hasPrevious(0)).toBe(false);
  });
});

describe('the next photo', () => {
  it('is offered before the last one', () => {
    expect(hasNext(1, 3)).toBe(true);
  });

  it('is not offered on the last one', () => {
    expect(hasNext(2, 3)).toBe(false);
  });
});
