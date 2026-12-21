import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, defer, EMPTY, NEVER, Subject, take } from 'rxjs';
import { type Browser, type Installation, installApp, type Offer } from './domain/install-app';

type InstallWorld = World & { installing?: Installing };

type Installing = {
  readonly offers: Subject<Offer>;
  readonly installs: Subject<void>;
  readonly asks: Subject<void>;
  readonly refusals: Subject<void>;
  readonly keptData: BehaviorSubject<boolean>;
  readonly shown: BehaviorSubject<Installation>;
};

const SYSTEMS: readonly Browser['system'][] = ['iphone', 'ipad', 'android', 'computer'];

const NAMES: readonly Browser['name'][] = ['safari', 'brave', 'firefox', 'announcing', 'embedded', 'other'];

const browserOf = (system: string | undefined, name: string | undefined): Browser => {
  const knownSystem = SYSTEMS.find((known) => known === system);
  const knownName = NAMES.find((known) => known === name);
  assert.ok(knownSystem !== undefined && knownName !== undefined, `Unknown browser: ${name} on ${system}`);
  return { system: knownSystem, name: knownName };
};

const wayShownBy = (browser: Browser): string => {
  const shown = new BehaviorSubject<Installation>({});
  installApp({
    browser: () => browser,
    isInstalledApp: () => false,
    keepData: () => EMPTY,
    offers: () => NEVER,
    installs: () => NEVER
  })({ asks: NEVER }).subscribe(shown);
  return shown.value.way ?? 'none';
};

const visited = (world: InstallWorld, browser: Browser, isInstalledApp: boolean): void => {
  const installing: Installing = {
    offers: new Subject(),
    installs: new Subject(),
    asks: new Subject(),
    refusals: new Subject(),
    keptData: new BehaviorSubject(false),
    shown: new BehaviorSubject<Installation>({})
  };
  installApp({
    browser: () => browser,
    isInstalledApp: () => isInstalledApp,
    keepData: () =>
      defer(() => {
        installing.keptData.next(true);
        return EMPTY;
      }),
    offers: () => installing.offers,
    installs: () => installing.installs
  })({ asks: installing.asks }).subscribe(installing.shown);
  world.installing = installing;
};

const installingIn = ({ installing }: InstallWorld): Installing => {
  assert.ok(installing, 'The visitor browses with no browser yet');
  return installing;
};

Given('the visitor browses with {string} on {string}', function browses(this: InstallWorld, name: string, system: string) {
  visited(this, browserOf(system, name), false);
});

Given(
  'the visitor has opened the installed app with {string} on {string}',
  function hasOpenedTheInstalledApp(this: InstallWorld, name: string, system: string) {
    visited(this, browserOf(system, name), true);
  }
);

When('the browser says it can install the app', function saysItCan(this: InstallWorld) {
  const { offers, refusals } = installingIn(this);
  offers.next(() => refusals.pipe(take(1)));
});

When('the visitor asks to install the app', function asksToInstall(this: InstallWorld) {
  installingIn(this).asks.next();
});

When('the visitor refuses in the window of the browser', function refuses(this: InstallWorld) {
  installingIn(this).refusals.next();
});

When('the browser has installed the app', function hasInstalled(this: InstallWorld) {
  installingIn(this).installs.next();
});

Then('each browser is offered its own way to install:', function eachBrowser(table: DataTable) {
  const expected = table.hashes();
  assert.deepEqual(
    expected.map(({ system, browser }) => wayShownBy(browserOf(system, browser))),
    expected.map(({ way }) => way)
  );
});

Then('the app offers the way {string}', function offersTheWay(this: InstallWorld, way: string) {
  assert.deepEqual(installingIn(this).shown.value, { way });
});

Then('the app explains the way {string}', function explainsTheWay(this: InstallWorld, way: string) {
  assert.deepEqual(installingIn(this).shown.value, { way, happened: 'explained' });
});

Then('the app offers no way to install', function offersNoWay(this: InstallWorld) {
  assert.deepEqual(installingIn(this).shown.value, {});
});

Then('the app says it is installed', function saysItIsInstalled(this: InstallWorld) {
  assert.deepEqual(installingIn(this).shown.value, { happened: 'installed' });
});

Then('the browser is asked to keep the data', function isAskedToKeep(this: InstallWorld) {
  assert.equal(installingIn(this).keptData.value, true);
});

Then('the browser is not asked to keep the data', function isNotAskedToKeep(this: InstallWorld) {
  assert.equal(installingIn(this).keptData.value, false);
});
