import { describe, expect, it } from 'vitest';
import { aboutCut } from './place-about.presenter';

describe('the text about a place', () => {
  it('is cut when long', () => {
    expect(aboutCut({ long: true }, 'procope', undefined)).toBe(true);
  });

  it('is whole once the visitor asks for it', () => {
    expect(aboutCut({ long: true }, 'procope', 'procope')).toBe(false);
  });

  it('is cut again on another place', () => {
    expect(aboutCut({ long: true }, 'procope', 'flore')).toBe(true);
  });

  it('is whole when short', () => {
    expect(aboutCut({ long: false }, 'procope', undefined)).toBe(false);
  });

  it('is not cut when there is none', () => {
    expect(aboutCut(undefined, 'procope', undefined)).toBe(false);
  });
});
