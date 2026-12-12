import { describe, expect, it } from 'vitest';
import { departureWords, stepWords } from './detail-words.presenter';

describe('the words of the detail of a transit route', () => {
  it('walk to a place', () => {
    expect(stepWords.walkTo('Elm Square')).toBe('Walk to Elm Square');
  });

  it('walk to another line to change', () => {
    expect(stepWords.transferTo('Metro 22')).toBe('Walk to the Metro 22 to change');
  });

  it('tell how long and how far a walk goes', () => {
    expect(stepWords.walked('3 min', '220 m')).toBe('3 min · 220 m');
  });

  it('take a line towards its terminus from a stop', () => {
    expect(stepWords.ride('Metro 21', 'Val-Fleuri', 'Elm Square')).toBe('Metro 21 towards Val-Fleuri, from Elm Square');
  });

  it('count one stop', () => {
    expect(stepWords.stops(1, '2 min')).toBe('1 stop · 2 min');
  });

  it('count several stops', () => {
    expect(stepWords.stops(4, '7 min')).toBe('4 stops · 7 min');
  });

  it('get off at a stop', () => {
    expect(stepWords.alight('Oak Gate')).toBe('Get off at Oak Gate');
  });

  it('tell the terminus of another departure', () => {
    expect(departureWords.towards('Bois-Joli')).toBe('towards Bois-Joli');
  });

  it('tell when another departure leaves', () => {
    expect(departureWords.leavesIn(4)).toBe('in 4 min');
  });

  it('tell that another departure leaves now', () => {
    expect(departureWords.leavesNow()).toBe('now');
  });
});
