import { describe, expect, it } from 'vitest';
import { pictogramPathIn } from './pictogram-path';

describe('path of a pictogram', () => {
  it('is the one its drawing holds', () => {
    expect(pictogramPathIn('<svg width="48" viewBox="0 0 24 24"><path d="M3 11h18"/></svg>')).toBe('M3 11h18');
  });

  it('is missing from a drawing without a path', () => {
    expect(pictogramPathIn('<svg viewBox="0 0 24 24"></svg>')).toBeUndefined();
  });

  it('is missing without a drawing', () => {
    expect(pictogramPathIn(undefined)).toBeUndefined();
  });
});
