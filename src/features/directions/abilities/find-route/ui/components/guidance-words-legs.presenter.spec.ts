import { describe, expect, it } from 'vitest';
import { guidanceWords } from './guidance-words.presenter';

const { legs } = guidanceWords;

describe('the words of the guidance along a transit route', () => {
  it('walk to a place', () => {
    expect(legs.walkTo('Elm Square')).toBe('Walk to Elm Square');
  });

  it('walk to a place by its entrance', () => {
    expect(legs.walkToAccess('Elm Square', '2')).toBe('Walk to Elm Square · entrance 2');
  });

  it('take a line towards its terminus', () => {
    expect(legs.board('Metro 22', 'Val-Fleuri')).toBe('Take the Metro 22 towards Val-Fleuri');
  });

  it('say where and when the line leaves', () => {
    expect(legs.boardAt('Elm Square', '02:05 PM')).toBe('At Elm Square · leaves 02:05 PM');
  });

  it('say where to board the train', () => {
    expect(legs.boardWhere('at the front')).toBe('board at the front');
  });
});

describe('the words of getting off a line', () => {
  it('get off at a stop', () => {
    expect(legs.alight('Oak Gate')).toBe('Get off at Oak Gate');
  });

  it('count one stop', () => {
    expect(legs.stops(1)).toBe('1 stop');
  });

  it('count several stops', () => {
    expect(legs.stops(6)).toBe('6 stops');
  });

  it('say when the line arrives', () => {
    expect(legs.arrivingAt('02:17 PM')).toBe('arrives 02:17 PM');
  });

  it('name the exit', () => {
    expect(legs.exitBy('3')).toBe('exit 3');
  });

  it('stay in the station for the transfer', () => {
    expect(legs.stay()).toBe('Stay in the station for the transfer');
  });
});

describe('the words read aloud along a transit route', () => {
  it('say the planned departure', () => {
    expect(guidanceWords.spokenBoard('Take the Metro 22', '02:05 PM')).toBe('Take the Metro 22, planned to leave at 02:05 PM.');
  });

  it('say the stops left', () => {
    expect(guidanceWords.spokenAlight('Get off at Oak Gate', '6 stops')).toBe('Get off at Oak Gate, in 6 stops.');
  });
});
