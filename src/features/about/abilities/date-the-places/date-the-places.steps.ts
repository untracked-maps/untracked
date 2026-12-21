import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, defer, type Observable, of, throwError } from 'rxjs';
import { type Dataset, dateThePlaces } from './domain/date-the-places';

type DateWorld = World & {
  opened: BehaviorSubject<boolean>;
  asked: number;
  day: string | undefined;
  told: boolean;
};

const following = (world: DateWorld, answer: () => Observable<Dataset>): void => {
  world.opened = new BehaviorSubject(false);
  world.asked = 0;
  world.told = false;
  dateThePlaces({
    dataset: () =>
      defer(() => {
        world.asked += 1;
        return answer();
      })
  })({ opened: world.opened }).subscribe((day) => {
    world.day = day;
    world.told = true;
  });
};

Given('the data of the places was modified on {string}', function modifiedOn(this: DateWorld, dateModified: string) {
  following(this, () => of({ '@type': 'Dataset', dateModified }));
});

Given('the data of the places gives no day', function givesNoDay(this: DateWorld) {
  following(this, () => of({ '@type': 'Dataset' }));
});

Given('the data of the places does not answer', function doesNotAnswer(this: DateWorld) {
  following(this, () => throwError(() => new Error('The data answered 503.')));
});

When('the visitor opens « About this map »', function opensAbout(this: DateWorld) {
  this.opened.next(true);
  this.opened.next(false);
});

Then('the places are said to date from {string}', function dateFrom(this: DateWorld, day: string) {
  assert.equal(this.day, day);
});

Then('the places are given no date', function noDate(this: DateWorld) {
  assert.deepEqual([this.told, this.day], [true, undefined]);
});

Then('the data of the places has been asked {int} time(s)', function askedTimes(this: DateWorld, times: number) {
  assert.equal(this.asked, times);
});
