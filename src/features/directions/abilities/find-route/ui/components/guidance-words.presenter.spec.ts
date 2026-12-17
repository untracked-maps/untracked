import { describe, expect, it } from 'vitest';
import { guidanceWords } from './guidance-words.presenter';

describe('the words of the guidance', () => {
  it('count minutes', () => {
    expect(guidanceWords.minutes(14)).toBe('14 min');
  });

  it('count hours and minutes', () => {
    expect(guidanceWords.hours(1, '15')).toBe('1 h 15');
  });

  it('say where to start', () => {
    expect(guidanceWords.turns.depart()).toBe('Head off');
  });

  it('turn left', () => {
    expect(guidanceWords.turns.left()).toBe('Turn left');
  });

  it('turn right', () => {
    expect(guidanceWords.turns.right()).toBe('Turn right');
  });
});

describe('the words of the places, the moment and the route left', () => {
  it('arrive at a place', () => {
    expect(guidanceWords.arrivalAt('Moon Bakery')).toBe('Arrive at Moon Bakery');
  });

  it('stop at a place', () => {
    expect(guidanceWords.stopAt('Arts Café')).toBe('Stop: Arts Café');
  });

  it('name the position of the visitor', () => {
    expect(guidanceWords.position()).toBe('Your position');
  });

  it('say now', () => {
    expect(guidanceWords.now()).toBe('Now');
  });

  it('say the visitor has left the route', () => {
    expect(guidanceWords.spokenOff()).toBe('You have left the route.');
  });

  it('say the visitor has arrived', () => {
    expect(guidanceWords.arrived()).toBe('You have arrived');
  });

  it('say aloud the visitor has arrived, and where', () => {
    expect(guidanceWords.spokenArrived('Lune')).toBe('You have arrived. Lune');
  });
});

describe('the words read aloud', () => {
  it('say the distance before the instruction', () => {
    expect(guidanceWords.spokenIn('350 meters', 'turn left')).toBe('In 350 meters, turn left.');
  });

  it('say the instruction alone', () => {
    expect(guidanceWords.spokenNow('Turn right')).toBe('Turn right.');
  });
});
