import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { Subject } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { type Notice, showNotice } from './domain/show-notice';

type Step = {
  readonly at: number;
  readonly happens: (inputs: { readonly told: Subject<Notice>; readonly acted: Subject<void> }) => void;
};

type NoticeWorld = World & {
  now?: number;
  steps?: readonly Step[];
  outdated?: Subject<void>;
  waited?: Subject<void>;
};

const SECOND = 1000;

const happened = (world: NoticeWorld, happens: Step['happens']): void => {
  const at = world.now ?? 0;
  world.now = at;
  world.steps = [...(world.steps ?? []), { at, happens }];
};

const tells = (world: NoticeWorld, notice: Notice): void => happened(world, ({ told }) => told.next(notice));

const readAt = ({ steps = [], now = 0 }: NoticeWorld): string | undefined => {
  const texts: (string | undefined)[] = [];
  const read: (string | undefined)[] = [];
  const scheduler = new TestScheduler(() => undefined);
  scheduler.run(() => {
    const told = new Subject<Notice>();
    const acted = new Subject<void>();
    showNotice({ told, acted }).subscribe((notice) => {
      texts.push(notice?.text);
    });
    steps.map(({ at, happens }) => scheduler.schedule(() => happens({ told, acted }), at));
    scheduler.schedule(() => {
      read.push(texts.at(-1));
    }, now);
  });
  return read.at(-1);
};

Given('the app tells {string}', function theAppTells(this: NoticeWorld, text: string) {
  tells(this, { text });
});

Given(
  'the app tells {string}, with the action {string}',
  function theAppTellsWithAnAction(this: NoticeWorld, text: string, label: string) {
    const outdated = new Subject<void>();
    this.outdated = outdated;
    tells(this, { text, action: { label, run: (): void => undefined, outdated } });
  }
);

Given('the app tells {string}, until the wait ends', function theAppTellsOfWait(this: NoticeWorld, text: string) {
  const until = new Subject<void>();
  this.waited = until;
  tells(this, { text, until });
});

When('the wait ends', function theWaitEnds(this: NoticeWorld) {
  happened(this, () => this.waited?.next());
});

When('{int} seconds pass', function secondsPass(this: NoticeWorld, seconds: number) {
  this.now = (this.now ?? 0) + seconds * SECOND;
});

When('the action of the notice becomes outdated', function theActionBecomesOutdated(this: NoticeWorld) {
  happened(this, () => this.outdated?.next());
});

When('the visitor takes the action of the notice', function theVisitorTakesTheAction(this: NoticeWorld) {
  happened(this, ({ acted }) => acted.next());
});

Then('the visitor reads {string}', function theVisitorReads(this: NoticeWorld, text: string) {
  assert.equal(readAt(this), text);
});

Then('the visitor reads no notice', function theVisitorReadsNoNotice(this: NoticeWorld) {
  assert.equal(readAt(this), undefined);
});
