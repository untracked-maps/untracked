import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, Subject } from 'rxjs';
import { type Memory, remindToInstall } from './domain/remind-to-install';

type RemindingWorld = World & { reminding?: Reminding };

type Reminding = {
  readonly day: BehaviorSubject<string>;
  readonly returns: Subject<void>;
  readonly signs: Subject<void>;
  readonly answers: Subject<void>;
  readonly free: BehaviorSubject<boolean>;
  readonly installable: BehaviorSubject<boolean>;
  readonly shown: BehaviorSubject<boolean>;
};

const startedFor = (world: RemindingWorld): Reminding => {
  if (world.reminding !== undefined) {
    return world.reminding;
  }
  const memory = new BehaviorSubject<Memory>({ days: [], used: false, later: [] });
  const reminding: Reminding = {
    day: new BehaviorSubject('2026-12-21'),
    returns: new Subject(),
    signs: new Subject(),
    answers: new Subject(),
    free: new BehaviorSubject(true),
    installable: new BehaviorSubject(true),
    shown: new BehaviorSubject(false)
  };
  remindToInstall({
    remembered: () => memory.value,
    remember: (next): void => memory.next(next),
    today: () => reminding.day.value
  })(reminding).subscribe(reminding.shown);
  world.reminding = reminding;
  return reminding;
};

Given('something is open on the map', function somethingIsOpen(this: RemindingWorld) {
  startedFor(this).free.next(false);
});

Given('the app cannot be installed', function cannotBeInstalled(this: RemindingWorld) {
  startedFor(this).installable.next(false);
});

Given('the visitor answered the reminder on {string}', function answeredTheReminder(this: RemindingWorld, day: string) {
  const reminding = startedFor(this);
  reminding.day.next(day);
  reminding.signs.next();
  reminding.answers.next();
});

When('the visitor opens the app on {string}', function opensTheApp(this: RemindingWorld, day: string) {
  const reminding = startedFor(this);
  reminding.day.next(day);
  reminding.returns.next();
});

When('the visitor gives a sign of use', function givesOneSign(this: RemindingWorld) {
  startedFor(this).signs.next();
});

When('the visitor closes everything on the map', function closesEverything(this: RemindingWorld) {
  startedFor(this).free.next(true);
});

Then('the app reminds the visitor to install it', function remindsTheVisitor(this: RemindingWorld) {
  assert.equal(startedFor(this).shown.value, true);
});

Then('the app does not remind the visitor to install it', function doesNotRemind(this: RemindingWorld) {
  assert.equal(startedFor(this).shown.value, false);
});
