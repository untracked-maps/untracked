import { describe, expect, it } from 'vitest';
import { exampleForms } from './search-examples.presenter';

describe('the examples typed in the search field', () => {
  it('come in a long form, and in a short one for a narrow field', () => {
    expect(exampleForms()).toEqual({
      long: ['restaurant open tomorrow 75008', 'bakery open sunday'],
      short: ['pizzeria open tonight', 'bakery on sunday']
    });
  });
});
