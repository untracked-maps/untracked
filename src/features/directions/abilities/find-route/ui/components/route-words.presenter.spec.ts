import { describe, expect, it } from 'vitest';
import { proposalWords, routeWords, trafficWords } from './route-words.presenter';

const NO_BREAK = '\u00a0';

describe('the words of a route', () => {
  it('count minutes', () => {
    expect(routeWords.minutes(12)).toBe('12 min');
  });

  it('count hours and minutes', () => {
    expect(routeWords.hours(1, '05')).toBe('1 h 05');
  });

  it('say how much longer a route takes', () => {
    expect(routeWords.more(3)).toBe(`3${NO_BREAK}min longer`);
  });

  it('say how much shorter a route takes', () => {
    expect(routeWords.fewer(3)).toBe(`3${NO_BREAK}min shorter`);
  });

  it('say how much farther a route of the same time goes', () => {
    expect(routeWords.sameTimeLonger('300 m')).toBe('Same time · 300 m longer');
  });

  it('call a route of the same time another route', () => {
    expect(routeWords.sameTime()).toBe('Another route, same time');
  });

  it('write a longer route on the map', () => {
    expect(routeWords.bubbleMore(3)).toBe(`+3${NO_BREAK}min`);
  });

  it('write a shorter route on the map', () => {
    expect(routeWords.bubbleLess(3)).toBe(`−3${NO_BREAK}min`);
  });

  it('write a route of the same time on the map', () => {
    expect(routeWords.bubbleSame()).toBe('Same time');
  });
});

describe('the words of the times of a route', () => {
  it('give the arrival and the length', () => {
    expect(routeWords.arrival('14:32', '2.4 km')).toBe('Arrives 14:32 · 2.4 km');
  });

  it('give the departure and the length', () => {
    expect(routeWords.departure('13:00', '2.4 km')).toBe('Leaves 13:00 · 2.4 km');
  });
});

describe('the words of the steps and choices of a route', () => {
  it('name the choice of a route', () => {
    expect(routeWords.choose('21 min', '3 min longer')).toBe('Choose the route of 21 min, 3 min longer');
  });

  it('start the steps', () => {
    expect(routeWords.turns.depart()).toBe('Head off');
  });

  it('turn left', () => {
    expect(routeWords.turns.left()).toBe('Turn left');
  });

  it('turn right', () => {
    expect(routeWords.turns.right()).toBe('Turn right');
  });

  it('arrive at the destination', () => {
    expect(routeWords.arrivalAt('Boulangerie Lune')).toBe('Arrive at Boulangerie Lune');
  });

  it('name the position of the visitor', () => {
    expect(routeWords.position()).toBe('Your position');
  });
});

describe('the words of the traffic', () => {
  it('tell the usual traffic of the departure', () => {
    expect(trafficWords.usual('heavy', 'Friday', '6 PM')).toBe(
      'Estimate with the usual heavy traffic on Friday around 6 PM. No real-time traffic: we do not track phones.'
    );
  });

  it('tell a route estimated on free-flowing roads', () => {
    expect(trafficWords.freeFlow()).toBe('Estimate on free-flowing roads');
  });

  it.each([
    ['light', 'light'],
    ['moderate', 'moderate'],
    ['heavy', 'heavy'],
    ['severe', 'very heavy']
  ] as const)('name the %s traffic', (level, word) => {
    expect(trafficWords.levels[level]()).toBe(word);
  });
});

describe('the words of the lines of a proposal', () => {
  it('write a metro line', () => {
    expect(proposalWords.badges.subway('21')).toBe('M 21');
  });

  it('write a train line', () => {
    expect(proposalWords.badges.rail('F')).toBe('RER F');
  });

  it('write a tram line', () => {
    expect(proposalWords.badges.tram('21')).toBe('T 21');
  });

  it('write a bus line', () => {
    expect(proposalWords.badges.bus('990')).toBe('Bus 990');
  });

  it('read a metro line', () => {
    expect(proposalWords.spoken.subway('21')).toBe('Metro 21');
  });

  it('read a train line', () => {
    expect(proposalWords.spoken.rail('F')).toBe('RER F');
  });

  it('read a tram line', () => {
    expect(proposalWords.spoken.tram('21')).toBe('Tram 21');
  });

  it('read a bus line', () => {
    expect(proposalWords.spoken.bus('990')).toBe('Bus 990');
  });

  it('read one line after another', () => {
    expect(proposalWords.followedBy('Metro 21', 'Tram 21')).toBe('Metro 21 then Tram 21');
  });
});

describe('the words of the departures of a proposal', () => {
  it('give the times of a proposal', () => {
    expect(proposalWords.span('14:01', '14:23')).toBe('14:01 → 14:23');
  });

  it('say in how many minutes to leave', () => {
    expect(proposalWords.leavesIn('Lilas', '1, 4 and 7')).toBe('From Lilas: in 1, 4 and 7 min');
  });

  it('say to leave now', () => {
    expect(proposalWords.leavesNow('Lilas')).toBe('From Lilas: now');
  });

  it('say to leave now, then later', () => {
    expect(proposalWords.leavesNowThen('Lilas', '3')).toBe('From Lilas: now, then in 3 min');
  });

  it('give the times the line passes', () => {
    expect(proposalWords.passes('Lilas', '18:34')).toBe('From Lilas: 18:34');
  });

  it('give the time and the terminus of a train', () => {
    expect(proposalWords.train('Lilas', '18:34', 'Val')).toBe('From Lilas: 18:34, towards Val');
  });
});
