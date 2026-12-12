import { describe, expect, it } from 'vitest';
import { proposalWords } from './proposal-words.presenter';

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

  it('read a proposal', () => {
    expect(proposalWords.card('22 min', '14:01', '14:23', 'Metro 21')).toBe('22 min, from 14:01 to 14:23, Metro 21');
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

describe('the words of the labels of a proposal', () => {
  it('read the price of a proposal', () => {
    expect(proposalWords.priced('22 min', '€2.55')).toBe('22 min, €2.55');
  });

  it('read a labelled proposal', () => {
    expect(proposalWords.labelled('Simplest', '22 min')).toBe('Simplest, 22 min');
  });

  it('label the earliest arrival', () => {
    expect(proposalWords.labels.earliest()).toBe('Earliest arrival');
  });

  it('label the fastest', () => {
    expect(proposalWords.labels.fastest()).toBe('Fastest');
  });

  it('label the simplest', () => {
    expect(proposalWords.labels.simplest()).toBe('Simplest');
  });
});
