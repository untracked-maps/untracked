import { describe, expect, it } from 'vitest';
import { firstOf } from './chosen-file';

describe('the chosen file', () => {
  it('is the first file chosen', () => {
    const photo = new File(['photo'], 'photo.jpg', { type: 'image/jpeg' });
    expect(firstOf([photo, new File([''], 'other.jpg')])).toBe(photo);
  });

  it('is none when nothing is chosen', () => {
    expect(firstOf([])).toBeUndefined();
  });

  it('is none when the field holds no list', () => {
    expect(firstOf(null)).toBeUndefined();
  });
});
