import assert from 'node:assert/strict';
import { Then, When, type World } from '@cucumber/cucumber';
import { lastValueFrom, of } from 'rxjs';
import { type ListedStatuses, showListedHours } from './domain/listed-hours';
import { readOpeningHours, statusAt, statusLater, weekAt } from './domain/opening-hours';
import type { HoursPlace } from './domain/show-opening-hours';

type DayWorld = World & {
  place: HoursPlace;
  statuses: ListedStatuses;
};

When(
  'the visitor asks at {string} whether it opens {int} day(s) ahead',
  async function theVisitorAsksWhetherItOpens(this: DayWorld, moment: string, daysAhead: number) {
    this.statuses = await lastValueFrom(
      showListedHours({ loadHoursReader: () => of({ readOpeningHours, statusAt, statusLater, weekAt }) })({
        listed: of({ places: [this.place], later: { daysAhead } }),
        time: of(Date.parse(moment))
      })
    );
  }
);

Then('it is {string} that day', function itIsThatDay(this: DayWorld, state: string) {
  assert.equal(this.statuses.get(this.place.id)?.state, state);
});

Then(
  'it is {string} until {string} at {string} that day',
  function itIsUntilThatDay(this: DayWorld, state: string, day: string, clock: string) {
    const [hour, minute] = clock.split(':').map(Number);
    const at = { hour, minute };
    assert.deepEqual(this.statuses.get(this.place.id), {
      state,
      closes: day === 'tonight' ? { day, at } : { day: 'weekday', weekday: day, at }
    });
  }
);
