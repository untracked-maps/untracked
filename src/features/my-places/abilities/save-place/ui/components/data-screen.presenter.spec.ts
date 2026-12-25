import { describe, expect, it } from 'vitest';
import { titleOf } from './data-screen.presenter';

describe('the title of a screen of the data of the visitor', () => {
  it.each([
    ['transfer', 'Transfer'],
    ['backup', 'Back up'],
    ['restore', 'Restore'],
    ['import', 'Your Google Maps places']
  ] as const)('of the %s is « %s »', (shown, title) => {
    expect(titleOf(shown)).toBe(title);
  });
});
