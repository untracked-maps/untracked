import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { type Touch, type TouchOutcome, touchTheMap } from './touch-the-map';

const LOUVRE = { longitude: 2.3377, latitude: 48.8606 };
const FLORE_AT = { longitude: 2.3325, latitude: 48.8541 };
const FLORE = { id: 'flore', name: 'Café de Flore', at: FLORE_AT };

const TOUCHES: Readonly<Record<string, Touch>> = {
  t: { press: 'touch', spot: LOUVRE },
  l: { press: 'long press', spot: LOUVRE },
  d: { press: 'touch', spot: LOUVRE, place: FLORE },
  p: { press: 'long press', spot: LOUVRE, place: FLORE },
  a: { press: 'touch', spot: LOUVRE, picking: true },
  b: { press: 'long press', spot: LOUVRE, picking: true },
  e: { press: 'touch', spot: LOUVRE, place: FLORE, picking: true },
  n: { press: 'touch', spot: LOUVRE, picking: false },
  g: { press: 'touch', spot: LOUVRE, place: FLORE, directing: true },
  h: { press: 'long press', spot: LOUVRE, place: FLORE, directing: true },
  j: { press: 'long press', spot: LOUVRE, directing: true },
  k: { press: 'touch', spot: LOUVRE, directing: true },
  m: { press: 'touch', spot: LOUVRE, place: FLORE, picking: true, directing: true },
  q: { press: 'touch', spot: LOUVRE, place: FLORE, directing: false },
  r: { press: 'touch', spot: LOUVRE, place: FLORE, bikeStation: 'rivoli', picking: true, directing: true },
  u: { press: 'long press', spot: LOUVRE, place: FLORE, bikeStation: 'rivoli' }
};

const OUTCOMES: Readonly<Record<string, TouchOutcome>> = {
  o: { kind: 'open place', id: 'flore' },
  i: { kind: 'inspect spot', spot: LOUVRE },
  c: { kind: 'close sheet' },
  s: { kind: 'take spot', spot: LOUVRE },
  f: { kind: 'take place', name: 'Café de Flore', at: FLORE_AT },
  z: { kind: 'nothing' },
  v: { kind: 'tell bike station', id: 'rivoli' }
};

const OPEN: Readonly<Record<string, boolean>> = { y: true, n: false };

const expectOutcomes = (touched: string, sheetOpen: string, expected: string): void =>
  new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ cold, expectObservable }) => {
    expectObservable(touchTheMap({ touched: cold(touched, TOUCHES), sheetOpen: cold(sheetOpen, OPEN) })).toBe(
      expected,
      OUTCOMES
    );
  });

describe('touchTheMap', () => {
  it('tells of the bike station touched before anything else', () => {
    expectOutcomes('-r', 'y', '-v');
  });

  it('opens the place under a bike station long-pressed', () => {
    expectOutcomes('-u', 'y', '-o');
  });

  it('opens the place of a dot touched', () => {
    expectOutcomes('-d', 'y', '-o');
  });

  it('opens the place of a dot long-pressed', () => {
    expectOutcomes('-p', 'y', '-o');
  });

  it('inspects an empty spot touched while no sheet has opened yet', () => {
    expectOutcomes('-t', '-', '-i');
  });

  it('closes the sheet open when an empty spot is touched', () => {
    expectOutcomes('-t', 'y', '-c');
  });

  it('inspects an empty spot touched once the sheet has closed', () => {
    expectOutcomes('--t', 'yn', '--i');
  });

  it('inspects an empty spot long-pressed while a sheet is open', () => {
    expectOutcomes('-l', 'y', '-i');
  });
});

describe('touchTheMap while the visitor chooses a point of a trip', () => {
  it('takes the spot touched', () => {
    expectOutcomes('-a', '-', '-s');
  });

  it('takes the spot touched while a sheet is open', () => {
    expectOutcomes('-a', 'y', '-s');
  });

  it('takes the spot long-pressed', () => {
    expectOutcomes('-b', 'y', '-s');
  });

  it('takes the place of the dot touched, with its name', () => {
    expectOutcomes('-e', 'y', '-f');
  });

  it('inspects the spot touched once the point is chosen', () => {
    expectOutcomes('-n', '-', '-i');
  });
});

describe('touchTheMap while the visitor follows directions', () => {
  it('opens nothing for the dot of a place touched', () => {
    expectOutcomes('-g', '-', '-z');
  });

  it('opens nothing for the dot of a place long-pressed', () => {
    expectOutcomes('-h', '-', '-z');
  });

  it('opens nothing for an empty spot long-pressed', () => {
    expectOutcomes('-j', '-', '-z');
  });

  it('closes no sheet for an empty spot touched', () => {
    expectOutcomes('-k', 'y', '-z');
  });

  it('takes the place touched while choosing a point of the trip', () => {
    expectOutcomes('-m', '-', '-f');
  });

  it('opens the place touched once the directions close', () => {
    expectOutcomes('-q', '-', '-o');
  });
});
