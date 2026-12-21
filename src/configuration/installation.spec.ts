import { describe, expect, it } from 'vitest';
import { INSTALL_OFFER, INSTALL_OFFER_BEFORE_START } from './installation';

describe('the offer of the browser before the app starts', () => {
  it('is kept where the app reads it', () => {
    expect(INSTALL_OFFER_BEFORE_START).toBe(
      `addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); globalThis.${INSTALL_OFFER} = event; });`
    );
  });

  it('is kept under a name of its own', () => {
    expect(INSTALL_OFFER).toBe('installOffer');
  });
});
