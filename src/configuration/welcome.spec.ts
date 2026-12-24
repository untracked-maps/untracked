import { describe, expect, it } from 'vitest';
import { WELCOME_BEFORE_FIRST_PAINT, WELCOME_STORAGE_KEY } from './welcome';

const REFUSAL_IGNORED = /^try \{ .+ \} catch \{\}$/u;

describe('welcome before the first paint', () => {
  it('leaves the page as it is when the browser refuses the storage', () => {
    expect(WELCOME_BEFORE_FIRST_PAINT).toMatch(REFUSAL_IGNORED);
  });

  it('reads the acknowledgement where the welcome card keeps it', () => {
    expect(WELCOME_BEFORE_FIRST_PAINT).toContain(`localStorage.getItem('${WELCOME_STORAGE_KEY}') === 'true'`);
  });

  it('marks the page as welcomed for the stylesheet', () => {
    expect(WELCOME_BEFORE_FIRST_PAINT).toContain("document.documentElement.dataset.welcomed = ''");
  });

  it('keeps the acknowledgement under the same key from one version to the next', () => {
    expect(WELCOME_STORAGE_KEY).toBe('untracked-maps.welcome.acknowledged');
  });
});
