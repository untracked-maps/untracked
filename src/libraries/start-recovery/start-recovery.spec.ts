import { describe, expect, it } from 'vitest';
import { RECOVER_BEFORE_START } from './start-recovery';

describe('the recovery of an app that cannot start', () => {
  it('stops once the app has started', () => {
    expect(RECOVER_BEFORE_START).toContain("'started' in state");
  });

  it('asks the site past the cache of the browser', () => {
    expect(RECOVER_BEFORE_START).toContain("fetch(location.pathname, { cache: 'reload' })");
  });
});
