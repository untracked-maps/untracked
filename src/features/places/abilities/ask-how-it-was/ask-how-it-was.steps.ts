import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, map, Subject } from 'rxjs';
import { askHowItWas, type Ended, type Memory, type Question } from './domain/ask-how-it-was';

type AskingWorld = World & {
  asking?: Asking;
};

type Asking = {
  readonly clock: BehaviorSubject<Date>;
  readonly memory: BehaviorSubject<Memory>;
  readonly rated: BehaviorSubject<readonly string[]>;
  readonly ends: Subject<Ended>;
  readonly returns: Subject<void>;
  readonly free: BehaviorSubject<boolean>;
  readonly answers: Subject<void>;
  readonly question: BehaviorSubject<Question>;
};

const PLACES: Readonly<Record<string, { readonly longitude: number; readonly latitude: number }>> = {
  'Café des Lilas': { longitude: 2.392, latitude: 48.877 },
  'Librairie du Canal': { longitude: 2.366, latitude: 48.871 }
};

const METRES_PER_DEGREE_OF_LATITUDE = 111_195;

const identifierOf = (name: string): string => name.toLowerCase().replaceAll(' ', '-');

const geoOf = (name: string): { readonly longitude: number; readonly latitude: number } =>
  PLACES[name] ?? { longitude: 0, latitude: 0 };

const startedFor = (world: AskingWorld): Asking => {
  if (world.asking !== undefined) {
    return world.asking;
  }
  const asking: Asking = {
    clock: new BehaviorSubject(new Date(0)),
    memory: new BehaviorSubject<Memory>({ arrivals: [], asked: [] }),
    rated: new BehaviorSubject<readonly string[]>([]),
    ends: new Subject(),
    returns: new Subject(),
    free: new BehaviorSubject(true),
    answers: new Subject(),
    question: new BehaviorSubject<Question>({ kind: 'none' })
  };
  askHowItWas({
    remembered: () => asking.memory.value,
    remember: (memory): void => asking.memory.next(memory),
    rated: (identifier) => asking.rated.pipe(map((places) => places.includes(identifier))),
    now: () => asking.clock.value
  })({ ends: asking.ends, returns: asking.returns, free: asking.free, answers: asking.answers }).subscribe(asking.question);
  world.asking = asking;
  return asking;
};

type Ending = { readonly arrived: boolean; readonly northOf?: number };

const ended = (world: AskingWorld, name: string, at: string, { arrived, northOf }: Ending): void => {
  const asking = startedFor(world);
  const geo = geoOf(name);
  asking.clock.next(new Date(at));
  asking.ends.next({
    to: { identifier: identifierOf(name), name, geo },
    arrived,
    position:
      northOf === undefined
        ? undefined
        : { longitude: geo.longitude, latitude: geo.latitude + northOf / METRES_PER_DEGREE_OF_LATITUDE }
  });
};

const cameBack = (world: AskingWorld, at: string, free: boolean): void => {
  const asking = startedFor(world);
  asking.clock.next(new Date(at));
  asking.free.next(free);
  asking.returns.next();
};

Given(
  'the visitor arrived at {string} by a guidance at {string}',
  function theVisitorArrived(this: AskingWorld, name: string, at: string) {
    ended(this, name, at, { arrived: true, northOf: 0 });
  }
);

Given(
  'the visitor finished a guidance to {string} {int} metres from it at {string}',
  function theVisitorFinishedNear(this: AskingWorld, name: string, metres: number, at: string) {
    ended(this, name, at, { arrived: false, northOf: metres });
  }
);

Given(
  'the visitor confirmed the arrival at {string} {int} metres from it at {string}',
  function theVisitorConfirmedFar(this: AskingWorld, name: string, metres: number, at: string) {
    ended(this, name, at, { arrived: true, northOf: metres });
  }
);

Given(
  'the visitor confirmed the arrival at {string} without a known position at {string}',
  function theVisitorConfirmedUnlocated(this: AskingWorld, name: string, at: string) {
    ended(this, name, at, { arrived: true });
  }
);

Given('the visitor has rated {string}', function theVisitorHasRated(this: AskingWorld, name: string) {
  const { rated } = startedFor(this);
  rated.next([...rated.value, identifierOf(name)]);
});

When('the visitor comes back to the app at {string}', function theVisitorComesBack(this: AskingWorld, at: string) {
  cameBack(this, at, true);
});

When(
  'the visitor comes back to the app at {string} with something open',
  function theVisitorComesBackBusy(this: AskingWorld, at: string) {
    cameBack(this, at, false);
  }
);

When('the visitor closes the question', function theVisitorCloses(this: AskingWorld) {
  startedFor(this).answers.next();
});

Then('the app asks how {string} was', function theAppAsks(this: AskingWorld, name: string) {
  assert.deepEqual(startedFor(this).question.value, {
    kind: 'asked',
    place: { identifier: identifierOf(name), name }
  });
});

Then('the app asks nothing', function theAppAsksNothing(this: AskingWorld) {
  assert.deepEqual(startedFor(this).question.value, { kind: 'none' });
});
