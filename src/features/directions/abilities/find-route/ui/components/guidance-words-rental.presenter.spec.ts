import { describe, expect, it } from 'vitest';
import { guidanceWords } from './guidance-words.presenter';

const { legs } = guidanceWords;

describe('the words of the guidance along a Vélib’ route', () => {
  it('walk to a station', () => {
    expect(legs.walkToStation('Lilas')).toBe('Walk to the Lilas station');
  });

  it('take a Vélib’ at a station to drop it at another', () => {
    expect(legs.take('Vélib’', 'Lilas', 'Verte')).toBe('Take a Vélib’ at Lilas, drop it at Verte');
  });

  it('drop the Vélib’ at a station', () => {
    expect(legs.drop('Vélib’', 'Verte')).toBe('Drop the Vélib’ at Verte');
  });
});
