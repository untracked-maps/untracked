import { describe, expect, it } from 'vitest';
import { stepWords } from './detail-words.presenter';

const { stations } = stepWords;

describe('the words of the entrances and exits', () => {
  it('name the best entrance', () => {
    expect(stations.entrance('2')).toBe('Best entrance: entrance 2');
  });

  it('name the best exit', () => {
    expect(stations.exit('3')).toBe('Best exit: take exit 3');
  });

  it('name the best exit and its street', () => {
    expect(stations.exitNamed('3', 'Mail des Sorbiers')).toBe('Best exit: take exit 3 · Mail des Sorbiers');
  });

  it('stay in the station for the transfer', () => {
    expect(stations.stay()).toBe('Stay in the station for the transfer');
  });
});

describe('the words of the car where to board', () => {
  it('place it at the front', () => {
    expect(stations.places.front()).toBe('at the front');
  });

  it('place it in the middle', () => {
    expect(stations.places.middle()).toBe('in the middle');
  });

  it('place it at the back', () => {
    expect(stations.places.back()).toBe('at the back');
  });

  it('count it among the cars', () => {
    expect(stations.board('at the front', 1, 5)).toBe('at the front of the train (car 1 of 5)');
  });
});
