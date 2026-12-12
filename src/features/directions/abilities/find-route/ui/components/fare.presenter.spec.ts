import { describe, expect, it } from 'vitest';
import { priceText } from './fare.presenter';

const spaced = (text: string): string => text.replaceAll(/\s/gu, ' ');

describe('the price of a route', () => {
  it('is written in the currency of the fare, as the locale writes it', () => {
    expect(spaced(priceText({ amount: 2.55, currency: 'EUR' }, 'fr'))).toBe('2,55 €');
  });

  it('keeps two decimals', () => {
    expect(priceText({ amount: 4.6, currency: 'EUR' }, 'en-GB')).toBe('€4.60');
  });

  it('is empty without a fare', () => {
    expect(priceText(undefined, 'fr')).toBe('');
  });
});
