import assert from 'node:assert/strict';
import { Given, Then, type World } from '@cucumber/cucumber';
import type { WallClock, When } from './domain/moments';
import type { NamedCategory } from './domain/named-category';

type TypedWorld = World & {
  clock: WallClock | undefined;
  namedInZone: NamedCategory | undefined;
};

const WEEKDAYS: readonly string[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DAYS_A_WEEK = 7;

const MINUTES_AN_HOUR = 60;

const clockOf = (weekday: string, time: string): WallClock => {
  const [hours, minutes] = time.split(':').map(Number);
  return { weekday: WEEKDAYS.indexOf(weekday), minutes: Number(hours) * MINUTES_AN_HOUR + Number(minutes) };
};

const daysAheadOf = (world: TypedWorld, day: string): number => {
  const relative = ['today', 'tomorrow'].indexOf(day);
  const weekday = WEEKDAYS.indexOf(day);
  return relative === -1 ? (weekday - (world.clock?.weekday ?? 0) + DAYS_A_WEEK) % DAYS_A_WEEK : relative;
};

const offered = (world: TypedWorld): readonly unknown[] => [
  world.namedInZone?.category,
  world.namedInZone?.when,
  world.namedInZone?.active,
  world.namedInZone?.dish
];

const asked = (category: string, when?: When, active?: readonly string[], dish?: string): readonly unknown[] => [
  category,
  when,
  active,
  dish
];

Given('it is {word} at {string} in Paris', function itIsAtInParis(this: TypedWorld, weekday: string, time: string) {
  this.clock = clockOf(weekday, time);
});

Then(
  'the search field offers the category {string} open now',
  function theSearchFieldOffersOpenNow(this: TypedWorld, category: string) {
    assert.deepEqual(offered(this), asked(category, { kind: 'now' }));
  }
);

Then(
  'the search field offers the category {string} open on {word}',
  function theSearchFieldOffersOpenOn(this: TypedWorld, category: string, day: string) {
    assert.deepEqual(offered(this), asked(category, { kind: 'day', daysAhead: daysAheadOf(this, day) }));
  }
);

Then(
  'the search field offers the category {string} open (on ){word} at {string}',
  function theSearchFieldOffersOpenAt(this: TypedWorld, category: string, day: string, time: string) {
    const when: When = { kind: 'at', daysAhead: daysAheadOf(this, day), minutes: clockOf('Sunday', time).minutes };
    assert.deepEqual(offered(this), asked(category, when));
  }
);

Then(
  'the search field offers the category {string} open tomorrow, in {string}',
  function theSearchFieldOffersOpenTomorrowIn(this: TypedWorld, category: string, zone: string) {
    const named = this.namedInZone;
    assert.deepEqual(
      [...offered(this), named !== undefined && 'zone' in named ? named.zone.name : undefined],
      [...asked(category, { kind: 'day', daysAhead: 1 }), zone]
    );
  }
);

Then(
  'the search field offers the category {string} with the filters {string}',
  function theSearchFieldOffersWithFilters(this: TypedWorld, category: string, filters: string) {
    assert.deepEqual(offered(this), asked(category, undefined, filters.split(', ')));
  }
);

Then(
  'the search field offers the category {string} serving {string}',
  function theSearchFieldOffersServing(this: TypedWorld, category: string, dish: string) {
    assert.deepEqual(offered(this), asked(category, undefined, undefined, dish));
  }
);
