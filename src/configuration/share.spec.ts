import { describe, expect, it } from 'vitest';
import { SHARED_TEXT_KEY } from '#libraries/share-target/share-target';
import { SHARED_FRAGMENT, SHARED_TEXT_BEFORE_START } from './share';

describe('the text shared to the app before the app starts', () => {
  it('leaves the address, for the place where the app reads it', () => {
    expect(SHARED_TEXT_BEFORE_START).toBe(
      `if (location.hash.startsWith('#${SHARED_TEXT_KEY}=')) { globalThis.${SHARED_FRAGMENT} = location.hash.slice(1); history.replaceState(null, '', location.pathname); }`
    );
  });

  it('is kept under a name of its own', () => {
    expect(SHARED_FRAGMENT).toBe('sharedFragment');
  });
});
