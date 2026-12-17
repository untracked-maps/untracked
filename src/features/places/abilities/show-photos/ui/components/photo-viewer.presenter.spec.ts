import { describe, expect, it } from 'vitest';
import { creditOf, hasNext, hasPrevious, slideAt, sourceOf } from './photo-viewer.presenter';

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

describe('the source of a photo', () => {
  it('is found on the site for a photo of the site', () => {
    expect(sourceOf((path) => `/untracked/${path}`, 'photos/cafe-01.svg')).toBe('/untracked/photos/cafe-01.svg');
  });
  it('is the photo itself for a photo the visitor took', () => {
    expect(sourceOf((path) => `/untracked/${path}`, 'data:image/jpeg;base64,/9j/')).toBe('data:image/jpeg;base64,/9j/');
  });
});

describe('the credit of a photo', () => {
  it('says a photo of the site is a sample', () => {
    expect(creditOf('photos/cafe-01.svg')).toBe('Sample image');
  });
  it('says the visitor took their photo', () => {
    expect(creditOf('data:image/jpeg;base64,/9j/')).toBe('Your photo');
  });
  it('says a sample before any photo', () => {
    expect(creditOf(undefined)).toBe('Sample image');
  });
});
