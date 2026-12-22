import assert from 'node:assert/strict';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { runInNewContext } from 'node:vm';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject } from 'rxjs';
import { APP_STARTED, RECOVER_BEFORE_START } from '#libraries/start-recovery/start-recovery';

type Failed = { readonly rel: string; readonly href: string };

type StartWorld = World & {
  failed?: readonly Failed[];
  answers?: readonly string[];
  started?: Readonly<Record<string, string>>;
  opened?: Opened;
};

type Opened = {
  readonly asked: BehaviorSubject<number>;
  readonly reloads: BehaviorSubject<number>;
  readonly waiting: BehaviorSubject<(() => void) | undefined>;
};

type Listener = (event: { readonly target: Failed }) => void;

const SECOND = 1000;

const TEN_SECONDS = 10_000;

const OLD_FILE = { rel: 'modulepreload', href: 'https://example.org/_app/immutable/entry/start.OLD.js' };

const IMAGE = { rel: '', href: '' };

const ANSWERS: Readonly<Record<string, { readonly ok: boolean; readonly page: string }>> = {
  'the old version': { ok: true, page: '<link href="/_app/immutable/entry/start.OLD.js" rel="modulepreload">' },
  'the new version': { ok: true, page: '<link href="/_app/immutable/entry/start.NEW.js" rel="modulepreload">' },
  'an error': { ok: false, page: 'Not found' }
};

const openedBy = ({ failed = [], answers = [], started = {} }: StartWorld): Opened => {
  const opened: Opened = {
    asked: new BehaviorSubject(0),
    reloads: new BehaviorSubject(0),
    waiting: new BehaviorSubject<(() => void) | undefined>(undefined)
  };
  const answered = (): Promise<unknown> => {
    const answer = ANSWERS[answers[opened.asked.value] ?? ''];
    opened.asked.next(opened.asked.value + 1);
    return answer === undefined
      ? Promise.reject(new Error('unreachable'))
      : Promise.resolve({ ok: answer.ok, text: () => Promise.resolve(answer.page) });
  };
  runInNewContext(RECOVER_BEFORE_START, {
    addEventListener: (_: string, listener: Listener) => failed.map((target) => listener({ target })),
    document: { documentElement: { dataset: { ...started } } },
    location: { pathname: '/', reload: () => opened.reloads.next(opened.reloads.value + 1) },
    fetch: answered,
    setTimeout: (again: () => void, delay: number) => {
      assert.equal(delay, TEN_SECONDS);
      opened.waiting.next(again);
    }
  });
  return opened;
};

const waited = async (opened: Opened, times: number): Promise<void> => {
  if (times > 0) {
    opened.waiting.value?.();
    await nextTurn();
    await waited(opened, times - 1);
  }
};

const openedIn = ({ opened }: StartWorld): Opened => {
  assert.ok(opened);
  return opened;
};

const isGone = (world: StartWorld, file: Failed): void => {
  world.failed = [...(world.failed ?? []), file];
};

Given('a file the app needs to start is gone', function startFileIsGone(this: StartWorld) {
  isGone(this, OLD_FILE);
});

Given('an image is gone', function imageIsGone(this: StartWorld) {
  isGone(this, IMAGE);
});

Given('the app has started', function appHasStarted(this: StartWorld) {
  this.started = { [APP_STARTED]: '' };
});

Given('the site gives the page of {string}', function siteGives(this: StartWorld, answer: string) {
  this.answers = [answer];
});

Given('the site gives in turn the pages of:', function siteGivesInTurn(this: StartWorld, answers: DataTable) {
  this.answers = answers.raw().flat();
});

When('the visitor opens the page of the old version', async function opensTheOldPage(this: StartWorld) {
  this.opened = openedBy(this);
  await nextTurn();
});

When('the visitor waits for {int} seconds', async function waitsFor(this: StartWorld, seconds: number) {
  await waited(openedIn(this), (seconds * SECOND) / TEN_SECONDS);
});

Then('the page has been asked {int} time(s)', function hasBeenAsked(this: StartWorld, times: number) {
  assert.equal(openedIn(this).asked.value, times);
});

Then('the page reloads', function pageReloads(this: StartWorld) {
  assert.equal(openedIn(this).reloads.value, 1);
});

Then('the page does not reload', function pageDoesNotReload(this: StartWorld) {
  assert.equal(openedIn(this).reloads.value, 0);
});
