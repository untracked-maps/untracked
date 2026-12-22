import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import {
  asyncScheduler,
  BehaviorSubject,
  from,
  map,
  mergeMap,
  type Observable,
  of,
  Subject,
  startWith,
  switchMap,
  takeUntil,
  timer
} from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { updateApp, updateNow } from './domain/update-app';

type Happening =
  | 'opened'
  | 'published'
  | 'returned'
  | 'busy'
  | 'done'
  | 'offline'
  | 'online'
  | 'text shared'
  | 'reloaded before'
  | 'file missing'
  | 'site silent'
  | 'update asked';

type UpdateWorld = World & {
  clock?: number;
  happenings?: readonly { readonly what: Happening; readonly at: number }[];
};

type Outcome = { readonly reloads: number; readonly offered: boolean; readonly refusals: number };

const SECOND = 1000;

const happen = (world: UpdateWorld, what: Happening): void => {
  const at = (world.clock ?? 0) + 1;
  world.clock = at;
  world.happenings = [...(world.happenings ?? []), { what, at }];
};

const waitFor = (world: UpdateWorld, seconds: number): void => {
  world.clock = (world.clock ?? 0) + seconds * SECOND;
};

type Happenings = NonNullable<UpdateWorld['happenings']>;

const each = (happenings: Happenings, wanted: Happening | undefined): Observable<unknown> =>
  from(happenings.filter(({ what }) => what === wanted)).pipe(mergeMap(({ at }) => timer(at)));

const heard = (happenings: Happenings, wanted: Happening): Observable<unknown> => {
  const sounds = new Subject<unknown>();
  each(happenings, wanted).subscribe(sounds);
  return sounds;
};

const during = (happenings: Happenings, start: Happening, end?: Happening): BehaviorSubject<boolean> => {
  const state = new BehaviorSubject(false);
  each(happenings, start).subscribe(() => state.next(true));
  each(happenings, end).subscribe(() => state.next(false));
  return state;
};

const not = (state: Observable<boolean>): Observable<boolean> => state.pipe(map((on: boolean) => !on));

const offersIn = (happenings: Happenings, reload: () => void): Observable<boolean> => {
  const hasHappened = (wanted: Happening): boolean => happenings.some(({ what }) => what === wanted);
  const published = during(happenings, 'published');
  const [busy, offline] = [during(happenings, 'busy', 'done'), during(happenings, 'offline', 'online')];
  const [returned, missing] = [heard(happenings, 'returned'), heard(happenings, 'file missing')];
  const update = updateApp({
    newVersion: () => of(published.value),
    openedFor: () => asyncScheduler.now() - (happenings.find(({ what }) => what === 'opened')?.at ?? 0),
    textArrived: () => hasHappened('text shared'),
    remembersReload: () => !hasHappened('reloaded before'),
    reload
  });
  return each(happenings, 'opened').pipe(
    switchMap(() =>
      update({
        returns: returned.pipe(startWith(undefined)),
        missing,
        free: not(busy),
        online: not(offline)
      })
    )
  );
};

const outcomeOf = ({ happenings = [], clock = 0 }: UpdateWorld): Outcome => {
  const reloads = new BehaviorSubject(0);
  const refusals = new BehaviorSubject(0);
  const offered = new BehaviorSubject(false);
  const reload = (): void => reloads.next(reloads.value + 1);
  const siteAnswers = (): Observable<boolean> => of(happenings.every(({ what }) => what !== 'site silent'));
  new TestScheduler(assert.deepEqual).run(() => {
    offersIn(happenings, reload)
      .pipe(takeUntil(timer(clock + 1)))
      .subscribe(offered);
    updateNow({ siteAnswers, reload })(each(happenings, 'update asked')).subscribe(() => refusals.next(refusals.value + 1));
  });
  return { reloads: reloads.value, offered: offered.value, refusals: refusals.value };
};

Given('a new version of the app is out', function newVersionIsOut(this: UpdateWorld) {
  happen(this, 'published');
});

Given('the visitor is busy on the map', function visitorIsBusy(this: UpdateWorld) {
  happen(this, 'busy');
});

Given('a text was shared to the app', function textWasShared(this: UpdateWorld) {
  happen(this, 'text shared');
});

Given('the app has already reloaded by itself', function hasReloaded(this: UpdateWorld) {
  happen(this, 'reloaded before');
});

Given('the site does not answer', function siteDoesNotAnswer(this: UpdateWorld) {
  happen(this, 'site silent');
});

Given('the update has been offered', function updateHasBeenOffered(this: UpdateWorld) {
  happen(this, 'opened');
  waitFor(this, 60);
  happen(this, 'published');
  happen(this, 'returned');
});

When('the visitor opens the app that was published before', function opensTheOldApp(this: UpdateWorld) {
  happen(this, 'opened');
});

When('a new version of the app comes out', function newVersionComesOut(this: UpdateWorld) {
  happen(this, 'published');
});

When('the visitor comes back to the app', function comesBack(this: UpdateWorld) {
  happen(this, 'returned');
});

When('the visitor is done on the map', function visitorIsDone(this: UpdateWorld) {
  happen(this, 'done');
});

When('the network goes', function networkGoes(this: UpdateWorld) {
  happen(this, 'offline');
});

When('the network comes back', function networkComesBack(this: UpdateWorld) {
  happen(this, 'online');
});

When('a file of the app is missing', function fileIsMissing(this: UpdateWorld) {
  happen(this, 'file missing');
});

When('the visitor updates the app', function updatesTheApp(this: UpdateWorld) {
  happen(this, 'update asked');
});

When('{int} seconds go by', function secondsGoBy(this: UpdateWorld, seconds: number) {
  waitFor(this, seconds);
});

Then('the app reloads by itself', function reloadsByItself(this: UpdateWorld) {
  assert.equal(outcomeOf(this).reloads, 1);
});

Then('the app reloads', function reloads(this: UpdateWorld) {
  assert.equal(outcomeOf(this).reloads, 1);
});

Then('the app stays as it is', function staysAsItIs(this: UpdateWorld) {
  assert.equal(outcomeOf(this).reloads, 0);
});

Then('the update is offered', function updateIsOffered(this: UpdateWorld) {
  assert.equal(outcomeOf(this).offered, true);
});

Then('no update is offered', function noUpdateIsOffered(this: UpdateWorld) {
  assert.equal(outcomeOf(this).offered, false);
});

Then('the visitor is told that there is no connection', function toldNoConnection(this: UpdateWorld) {
  assert.equal(outcomeOf(this).refusals, 1);
});
