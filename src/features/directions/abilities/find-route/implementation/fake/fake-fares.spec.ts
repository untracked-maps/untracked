import { describe, expect, it } from 'vitest';
import { fareOf } from './fake-fares';

describe('the fares of the fake service, single tickets of Île-de-France', () => {
  it('cost one ticket for the subway and the train, even with a transfer', () => {
    expect(fareOf(['subway', 'rail'])).toEqual({ amount: 2.55, currency: 'EUR' });
  });

  it('cost one bus and tram ticket for the bus and the tram', () => {
    expect(fareOf(['bus', 'tram'])).toEqual({ amount: 2.05, currency: 'EUR' });
  });

  it('cost two tickets for the subway then the bus', () => {
    expect(fareOf(['subway', 'bus'])).toEqual({ amount: 4.6, currency: 'EUR' });
  });

  it('cost three tickets for the subway, the bus, then the subway again', () => {
    expect(fareOf(['subway', 'bus', 'subway'])).toEqual({ amount: 7.15, currency: 'EUR' });
  });
});
