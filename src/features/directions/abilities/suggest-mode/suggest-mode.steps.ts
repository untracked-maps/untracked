import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, of } from 'rxjs';
import type { Bike } from '../../domain/bike';
import type { Mode } from '../../domain/mode';
import { type Suggestion, suggestMode } from './domain/suggest-mode';

type Coordinates = Parameters<ReturnType<typeof suggestMode>>[0]['destination'];

type SuggestModeWorld = World & {
  lastMode?: Mode;
  lastBike?: Bike;
  standing?: BehaviorSubject<Coordinates | undefined>;
  kept?: BehaviorSubject<Mode | undefined>;
  suggestion?: Suggestion;
};

const PLACE: Coordinates = { longitude: 2.36, latitude: 48.86 };

const EARTH_RADIUS = 6_371_008.8;
const DEGREES_PER_HALF_TURN = 180;
const METRES_PER_DEGREE_OF_LATITUDE = (EARTH_RADIUS * Math.PI) / DEGREES_PER_HALF_TURN;

const metresFromThePlace = (metres: number): Coordinates => ({
  longitude: PLACE.longitude,
  latitude: PLACE.latitude + metres / METRES_PER_DEGREE_OF_LATITUDE
});

const standing = (world: SuggestModeWorld): BehaviorSubject<Coordinates | undefined> => {
  world.standing ??= new BehaviorSubject<Coordinates | undefined>(undefined);
  return world.standing;
};

Given('the visitor is {int} metres from the place', function theVisitorIsFromThePlace(this: SuggestModeWorld, metres: number) {
  standing(this).next(metresFromThePlace(metres));
});

Given('the position of the visitor is not known', function thePositionIsNotKnown(this: SuggestModeWorld) {
  standing(this).next(undefined);
});

When('the visitor looks at the place', function theVisitorLooksAtThePlace(this: SuggestModeWorld) {
  const kept = new BehaviorSubject(this.lastMode);
  this.kept = kept;
  suggestMode({ keptMode: () => kept, keptBike: () => of(this.lastBike) })({
    positions: standing(this),
    destination: PLACE
  }).subscribe((suggestion) => {
    this.suggestion = suggestion;
  });
});

When(
  'the position of the visitor arrives {int} metres from the place',
  function thePositionArrivesFromThePlace(this: SuggestModeWorld, metres: number) {
    standing(this).next(metresFromThePlace(metres));
  }
);

When('the visitor walks to {int} metres from the place', function theVisitorWalksTo(this: SuggestModeWorld, metres: number) {
  standing(this).next(metresFromThePlace(metres));
});

When('the visitor keeps the {string} as their mode', function theVisitorKeepsTheMode(this: SuggestModeWorld, mode: Mode) {
  this.kept?.next(mode);
});

Then(
  'the suggestion is {string} in {int} minutes',
  function theSuggestionIs(this: SuggestModeWorld, mode: Mode, minutes: number) {
    assert.deepEqual(this.suggestion, { kind: 'estimated', mode, minutes });
  }
);

Then('no time is suggested, the visitor being next to the place', function noTimeNextToThePlace(this: SuggestModeWorld) {
  assert.deepEqual(this.suggestion, { kind: 'near' });
});

Then('no time is suggested, the position being unknown', function noTimeWithoutPosition(this: SuggestModeWorld) {
  assert.deepEqual(this.suggestion, { kind: 'unknown' });
});
