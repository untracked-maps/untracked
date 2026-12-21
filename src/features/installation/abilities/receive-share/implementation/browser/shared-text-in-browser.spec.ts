import { describe, expect, it } from 'vitest';
import { sharedTextInBrowser } from './shared-text-in-browser';

describe('the shared text kept while the app starts', () => {
  it('is read where the page kept it', () => {
    expect(sharedTextInBrowser({ kept: 'shared=Le+Flore' }, 'kept').sharedText()).toBe('Le Flore');
  });

  it('is none when nothing was shared', () => {
    expect(sharedTextInBrowser({}, 'kept').sharedText()).toBeUndefined();
  });

  it('is no longer kept once forgotten', () => {
    const host = { kept: 'shared=Louvre' };
    sharedTextInBrowser(host, 'kept').forget();

    expect(host).toEqual({});
  });
});
