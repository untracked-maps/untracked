import { describe, expect, it } from 'vitest';
import type { Ride } from '../../domain/itinerary';
import { boardingOf, entranceText, exitText, type StationWords } from './station-advice.presenter';

const WORDS: StationWords = {
  entrance: (code) => `entrance ${code}`,
  exit: (code) => `exit ${code}`,
  exitNamed: (code, name) => `exit ${code} · ${name}`,
  stay: () => 'stay',
  places: { front: () => 'front', middle: () => 'middle', back: () => 'back' },
  board: (where, car, cars) => `${where} (${car} of ${cars})`
};

const RIDE: Ride = {
  stops: [],
  headsign: 'Val-Fleuri',
  from: 'Les Tilleuls',
  to: 'Cité Lumière',
  line: { kind: 'rail', name: 'F', color: '2D5F8B', textColor: 'FFFFFF' },
  arrival: new Date('2026-12-14T07:30:00Z'),
  departure: new Date('2026-12-14T07:12:00Z')
};

const boardingAt = (car: number, cars: number): string | undefined =>
  boardingOf({ ...RIDE, board: { car, cars } }, WORDS)?.text;

describe('the entrance and the exit of a ride', () => {
  it('name the best entrance', () => {
    expect(entranceText({ ...RIDE, entrance: { code: '2' } }, WORDS)).toBe('entrance 2');
  });

  it('say nothing of an unknown entrance', () => {
    expect(entranceText(RIDE, WORDS)).toBe('');
  });

  it('say nothing of an entrance when no ride follows', () => {
    expect(entranceText(undefined, WORDS)).toBe('');
  });

  it('name the best exit and its street', () => {
    expect(exitText({ ...RIDE, exit: { code: '3', name: 'Mail des Sorbiers' } }, WORDS)).toBe('exit 3 · Mail des Sorbiers');
  });

  it('name the best exit alone when its street is unknown', () => {
    expect(exitText({ ...RIDE, exit: { code: '3' } }, WORDS)).toBe('exit 3');
  });

  it('say nothing of an unknown exit', () => {
    expect(exitText(RIDE, WORDS)).toBe('');
  });

  it('stay in the station for a short transfer', () => {
    expect(exitText({ ...RIDE, stays: true, exit: { code: '3' } }, WORDS)).toBe('stay');
  });
});

describe('the car where to board', () => {
  it('is at the front in the first third', () => {
    expect(boardingAt(1, 6)).toBe('front (1 of 6)');
  });

  it('is at the front up to the end of the first third', () => {
    expect(boardingAt(2, 6)).toBe('front (2 of 6)');
  });

  it('is in the middle in the second third', () => {
    expect(boardingAt(3, 6)).toBe('middle (3 of 6)');
  });

  it('is in the middle up to the end of the second third', () => {
    expect(boardingAt(4, 6)).toBe('middle (4 of 6)');
  });

  it('is at the back in the last third', () => {
    expect(boardingAt(5, 6)).toBe('back (5 of 6)');
  });

  it('is unknown when the service does not tell it', () => {
    expect(boardingOf(RIDE, WORDS)).toBeUndefined();
  });

  it('keeps its rank and the length of the train', () => {
    expect(boardingOf({ ...RIDE, board: { car: 2, cars: 5 } }, WORDS)).toEqual({ text: 'middle (2 of 5)', car: 2, cars: 5 });
  });
});
